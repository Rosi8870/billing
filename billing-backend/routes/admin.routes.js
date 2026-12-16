const express = require("express");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const IssuedLicense = require("../models/IssuedLicense");
const User = require("../models/User");

const router = express.Router();

const PLAN_INFO = {
  "30D": { name: "30-Day Trial", days: 30, inr: 500, usd: 9 },
  "3M": { name: "3 Months", days: 90, inr: 1299, usd: 24 },
  "6M": { name: "6 Months", days: 180, inr: 2299, usd: 45 },
  "1Y": { name: "1 Year", days: 365, inr: 3999, usd: 79 },
  LT: { name: "Lifetime", days: null, inr: 9999, usd: 199 },
};

function getLicenseSecret() {
  return process.env.LICENSE_SECRET || "softgenz-license-hmac-2026-secret-key";
}

function hmacHex8(message) {
  return crypto
    .createHmac("sha256", getLicenseSecret())
    .update(message)
    .digest("hex")
    .slice(0, 8)
    .toUpperCase();
}

function signKey(planCode, machineId = "") {
  const prefix = machineId ? "SGZ2" : "SGZ1";
  const bodyHex = machineId || crypto.randomBytes(4).toString("hex").toUpperCase();
  const sig = hmacHex8(`${prefix}-${planCode}-${bodyHex}`);
  return `${prefix}-${planCode}-${bodyHex}-${sig}`;
}

function calcExpiresAt(days) {
  if (!days) return null;
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

function requireAdminPanel(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ msg: "Admin authentication required" });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded.adminPanel) {
      return res.status(403).json({ msg: "Forbidden" });
    }
    req.admin = decoded;
    next();
  } catch {
    res.status(401).json({ msg: "Invalid or expired admin session" });
  }
}

router.post("/login", (req, res) => {
  const expectedUser = process.env.ADMIN_PANEL_USER;
  const expectedPass = process.env.ADMIN_PANEL_PASS;
  if (!expectedUser || !expectedPass) {
    return res.status(500).json({ msg: "Admin panel credentials are not configured on server" });
  }

  const username = String(req.body?.username || "").trim();
  const password = String(req.body?.password || "");

  if (username !== expectedUser || password !== expectedPass) {
    return res.status(401).json({ msg: "Invalid admin username or password" });
  }

  const token = jwt.sign({ adminPanel: true, username }, process.env.JWT_SECRET, {
    expiresIn: "12h",
  });
  res.json({ token });
});

router.get("/keys", requireAdminPanel, async (req, res) => {
  try {
    const allKeys = await IssuedLicense.find().sort({ createdAt: -1 });
    const now = new Date();
    const soon = new Date(Date.now() + 15 * 86400000);

    const stats = {
      total: allKeys.length,
      active: allKeys.filter((k) => k.status !== "Revoked" && (!k.expiresAt || new Date(k.expiresAt) >= now)).length,
      revoked: allKeys.filter((k) => k.status === "Revoked").length,
      expiringSoon: allKeys.filter(
        (k) => k.status !== "Revoked" && k.expiresAt && new Date(k.expiresAt) >= now && new Date(k.expiresAt) <= soon
      ).length,
      inrRevenue: allKeys
        .filter((k) => k.paymentStatus === "Paid" && (k.currency || "INR") === "INR")
        .reduce((sum, k) => sum + (Number(k.amountPaid) || 0), 0),
      usdRevenue: allKeys
        .filter((k) => k.paymentStatus === "Paid" && k.currency === "USD")
        .reduce((sum, k) => sum + (Number(k.amountPaid) || 0), 0),
    };

    const search = String(req.query.search || "").trim().toLowerCase();
    const filterMode = String(req.query.filter || "all");

    const filtered = allKeys.filter((k) => {
      if (search) {
        const hay = `${k.shopName} ${k.customerPhone} ${k.key} ${k.machineId} ${k.notes}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      if (filterMode === "active") {
        return k.status !== "Revoked" && (!k.expiresAt || new Date(k.expiresAt) >= now);
      }
      if (filterMode === "expiring") {
        return k.status !== "Revoked" && k.expiresAt && new Date(k.expiresAt) >= now && new Date(k.expiresAt) <= soon;
      }
      if (filterMode === "revoked") {
        return k.status === "Revoked";
      }
      if (filterMode === "pending") {
        return k.paymentStatus === "Pending";
      }
      return true;
    });

    res.json({ items: filtered.slice(0, 200), stats });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/generate-key", requireAdminPanel, async (req, res) => {
  try {
    const planCode = PLAN_INFO[req.body?.planCode] ? req.body.planCode : "LT";
    const info = PLAN_INFO[planCode];
    const shopName = String(req.body?.shopName || "").trim() || "Unassigned Shop";
    const customerPhone = String(req.body?.customerPhone || "").trim();
    const shopGstin = String(req.body?.shopGstin || "").trim().toUpperCase();
    const shopAddress = String(req.body?.shopAddress || "").trim();
    const machineId = String(req.body?.machineId || "").trim().toUpperCase();
    if (machineId && !/^[0-9A-F]{8}$/.test(machineId)) {
      return res.status(400).json({ msg: "Machine ID must be 8 hex characters (e.g. 9F4A2C1E)" });
    }
    const whiteLabel = Boolean(req.body?.whiteLabel);
    const remoteId = String(req.body?.remoteId || "").trim();
    const installedAt = req.body?.installedAt ? new Date(req.body.installedAt) : new Date();
    const amcExpiresAt = req.body?.amcExpiresAt
      ? new Date(req.body.amcExpiresAt)
      : planCode === "LT"
      ? calcExpiresAt(365)
      : null;
    const supportNotes = String(req.body?.supportNotes || "").trim();
    const notes = String(req.body?.notes || "").trim();
    const currency = req.body?.currency === "USD" ? "USD" : "INR";
    const paymentStatus = ["Paid", "Pending", "Free"].includes(req.body?.paymentStatus)
      ? req.body.paymentStatus
      : "Paid";
    const defaultAmount = paymentStatus === "Free" ? 0 : currency === "USD" ? info.usd : info.inr;
    const amountPaid =
      req.body?.amountPaid !== undefined && req.body?.amountPaid !== ""
        ? Math.max(0, Number(req.body.amountPaid) || 0)
        : defaultAmount;

    const key = signKey(planCode, machineId);
    const doc = await IssuedLicense.create({
      key,
      shopName,
      customerPhone,
      shopGstin,
      shopAddress,
      machineId,
      whiteLabel,
      remoteId,
      installedAt,
      amcExpiresAt,
      supportNotes,
      notes,
      plan: info.name,
      planCode,
      amountPaid,
      currency,
      paymentStatus,
      status: "Active",
      expiresAt: calcExpiresAt(info.days),
    });

    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/keys/:id", requireAdminPanel, async (req, res) => {
  try {
    const allowed = {};
    if (req.body.shopName !== undefined) allowed.shopName = String(req.body.shopName).trim() || "Unassigned Shop";
    if (req.body.customerPhone !== undefined) allowed.customerPhone = String(req.body.customerPhone).trim();
    if (req.body.shopGstin !== undefined) allowed.shopGstin = String(req.body.shopGstin).trim().toUpperCase();
    if (req.body.shopAddress !== undefined) allowed.shopAddress = String(req.body.shopAddress).trim();
    if (req.body.whiteLabel !== undefined) allowed.whiteLabel = Boolean(req.body.whiteLabel);
    if (req.body.remoteId !== undefined) allowed.remoteId = String(req.body.remoteId).trim();
    if (req.body.installedAt !== undefined) allowed.installedAt = req.body.installedAt ? new Date(req.body.installedAt) : null;
    if (req.body.amcExpiresAt !== undefined) allowed.amcExpiresAt = req.body.amcExpiresAt ? new Date(req.body.amcExpiresAt) : null;
    if (req.body.supportNotes !== undefined) allowed.supportNotes = String(req.body.supportNotes).trim();
    if (req.body.notes !== undefined) allowed.notes = String(req.body.notes).trim();
    if (req.body.amountPaid !== undefined) allowed.amountPaid = Math.max(0, Number(req.body.amountPaid) || 0);
    if (["INR", "USD"].includes(req.body.currency)) allowed.currency = req.body.currency;
    if (["Paid", "Pending", "Free"].includes(req.body.paymentStatus)) allowed.paymentStatus = req.body.paymentStatus;
    if (["Active", "Revoked"].includes(req.body.status)) allowed.status = req.body.status;

    const updated = await IssuedLicense.findByIdAndUpdate(req.params.id, { $set: allowed }, { new: true });
    if (!updated) return res.status(404).json({ msg: "License not found" });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/keys/:id/renew", requireAdminPanel, async (req, res) => {
  try {
    const existing = await IssuedLicense.findById(req.params.id);
    if (!existing) return res.status(404).json({ msg: "License not found" });

    const planCode = PLAN_INFO[req.body?.planCode] ? req.body.planCode : existing.planCode;
    const info = PLAN_INFO[planCode];
    const machineId =
      req.body?.machineId !== undefined
        ? String(req.body.machineId).trim().toUpperCase()
        : existing.machineId || "";
    if (machineId && !/^[0-9A-F]{8}$/.test(machineId)) {
      return res.status(400).json({ msg: "Machine ID must be 8 hex characters" });
    }

    const newKey = signKey(planCode, machineId);
    existing.key = newKey;
    existing.planCode = planCode;
    existing.plan = info.name;
    existing.machineId = machineId;
    existing.status = "Active";
    existing.expiresAt = calcExpiresAt(info.days);
    if (req.body?.amountPaid !== undefined && req.body?.amountPaid !== "") {
      existing.amountPaid = Math.max(0, Number(req.body.amountPaid) || 0);
    }
    if (["Paid", "Pending", "Free"].includes(req.body?.paymentStatus)) {
      existing.paymentStatus = req.body.paymentStatus;
    }
    await existing.save();
    res.json(existing);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/keys/:id", requireAdminPanel, async (req, res) => {
  try {
    await IssuedLicense.findByIdAndDelete(req.params.id);
    res.json({ msg: "Deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/verify-key", requireAdminPanel, (req, res) => {
  const raw = String(req.body?.key || "").trim().toUpperCase();
  const parts = raw.split("-");
  if (
    parts.length !== 4 ||
    (parts[0] !== "SGZ1" && parts[0] !== "SGZ2") ||
    !PLAN_INFO[parts[1]] ||
    !/^[0-9A-F]{8}$/.test(parts[2]) ||
    !/^[0-9A-F]{8}$/.test(parts[3])
  ) {
    return res.json({ ok: false, msg: "Invalid format (expected SGZ1/SGZ2-XX-XXXXXXXX-XXXXXXXX)" });
  }
  const expected = hmacHex8(`${parts[0]}-${parts[1]}-${parts[2]}`);
  if (parts[3] === expected) {
    const lockNote = parts[0] === "SGZ2" ? ` (Locked to Machine ${parts[2]})` : " (Any PC)";
    return res.json({ ok: true, msg: `Valid key - Plan: ${PLAN_INFO[parts[1]].name}${lockNote}` });
  }
  res.json({ ok: false, msg: "Invalid key signature" });
});

// ---------- WEB USERS & DEMO CONTROLS ----------
router.get("/web-users", requireAdminPanel, async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ _id: 1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/web-users", requireAdminPanel, async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    const role = req.body?.role === "admin" ? "admin" : "staff";
    if (!name || !email || password.length < 6) {
      return res.status(400).json({ msg: "Name, email, and password (min 6 chars) required" });
    }
    if (await User.findOne({ email })) {
      return res.status(400).json({ msg: "User already exists" });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const created = await User.create({ name, email, password: hashedPassword, role });
    res.status(201).json({ _id: created._id, name: created.name, email: created.email, role: created.role });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/reset-demo-user", requireAdminPanel, async (req, res) => {
  try {
    const hashedPassword = await bcrypt.hash("demo123", 10);
    const user = await User.findOneAndUpdate(
      { email: "demo@softgenz.com" },
      { $set: { name: "Demo Admin", email: "demo@softgenz.com", password: hashedPassword, role: "admin" } },
      { upsert: true, new: true }
    );
    res.json({ msg: "Demo account reset to demo@softgenz.com / demo123", userId: user._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/web-users/:id", requireAdminPanel, async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ msg: "User deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
