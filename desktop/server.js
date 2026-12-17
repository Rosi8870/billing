const express = require("express");
const cors = require("cors");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const {
  initDb,
  saveDb,
  newId,
  queryAll,
  queryOne,
  runSql,
  getDbPath,
  getAutoBackupConfig,
  setAutoBackupFolder,
  restoreDbFromFile,
} = require("./db");
const generateInvoicePDF = require("./generateInvoicePDF");

const JWT_SECRET = "softgenz-desktop-local-jwt-secret";
const LICENSE_SECRET = "softgenz-license-hmac-2026-secret-key";

const PLAN_MAP = {
  "30D": { label: "30-Day Trial", days: 30 },
  "3M": { label: "3 Months", days: 90 },
  "6M": { label: "6 Months", days: 180 },
  "1Y": { label: "1 Year", days: 365 },
  LT: { label: "Lifetime", days: null },
};

function getMachineId() {
  const ifaces = os.networkInterfaces();
  let mac = "";
  for (const list of Object.values(ifaces)) {
    for (const item of list || []) {
      if (!item.internal && item.mac && item.mac !== "00:00:00:00:00:00") {
        mac = item.mac;
        break;
      }
    }
    if (mac) break;
  }
  const raw = `${os.hostname()}|${os.platform()}|${os.arch()}|${os.cpus()?.[0]?.model || ""}|${mac}`;
  return crypto.createHash("sha256").update(raw).digest("hex").slice(0, 8).toUpperCase();
}

function verifyLicenseKey(rawKey) {
  const key = String(rawKey || "").trim().toUpperCase();
  const parts = key.split("-");
  if (parts.length !== 4 || (parts[0] !== "SGZ1" && parts[0] !== "SGZ2")) {
    return { valid: false, msg: "Invalid license key format" };
  }
  const [prefix, planCode, midOrRand, sigHex] = parts;
  const planInfo = PLAN_MAP[planCode];
  if (!planInfo || !/^[0-9A-F]{8}$/.test(midOrRand) || !/^[0-9A-F]{8}$/.test(sigHex)) {
    return { valid: false, msg: "Invalid license key structure" };
  }
  if (prefix === "SGZ2" && midOrRand !== getMachineId()) {
    return {
      valid: false,
      msg: `This license key is locked to another PC (Expected Machine ID: ${getMachineId()})`,
    };
  }
  const expectedSig = crypto
    .createHmac("sha256", LICENSE_SECRET)
    .update(`${prefix}-${planCode}-${midOrRand}`)
    .digest("hex")
    .slice(0, 8)
    .toUpperCase();
  if (sigHex !== expectedSig) {
    return { valid: false, msg: "Invalid license key signature" };
  }
  let expiresAt = null;
  if (planInfo.days) {
    const exp = new Date();
    exp.setDate(exp.getDate() + planInfo.days);
    expiresAt = exp.toISOString();
  }
  return {
    valid: true,
    key,
    plan: planInfo.label,
    planCode,
    expiresAt,
    machineLocked: prefix === "SGZ2",
  };
}

function maskKey(key) {
  const parts = String(key || "").split("-");
  if (parts.length !== 4) return "****";
  return `${parts[0]}-${parts[1]}-****-${parts[3]}`;
}

const DEFAULT_SETTINGS = {
  businessName: "SoftGenz Store",
  tagline: "POS & GST Billing",
  address: "",
  phone: "",
  email: "",
  gstin: "",
  invoicePrefix: "INV-",
  footerNote: "Thank you for your business!",
  whiteLabel: false,
  silentPrint: false,
  hotkeys: {
    focusSearch: "F2",
    openScanner: "F4",
    quickCustomer: "F8",
    holdBill: "F9",
    checkout: "F10",
  },
};

function rowToProduct(row) {
  if (!row) return null;
  return {
    ...row,
    costPrice: Number(row.costPrice) || 0,
    price: Number(row.price) || 0,
    gstPercent: Number(row.gstPercent) || 0,
    stock: Number(row.stock) || 0,
    lowStockThreshold: Number(row.lowStockThreshold) || 10,
  };
}

function rowToInvoice(row) {
  if (!row) return null;
  return {
    _id: row._id,
    invoiceNumber: row.invoiceNumber,
    customer: JSON.parse(row.customerJson || "{}"),
    items: JSON.parse(row.itemsJson || "[]"),
    subTotal: Number(row.subTotal) || 0,
    discountPercent: Number(row.discountPercent) || 0,
    discountAmount: Number(row.discountAmount) || 0,
    gstTotal: Number(row.gstTotal) || 0,
    grandTotal: Number(row.grandTotal) || 0,
    notes: row.notes || "",
    paymentMethod: row.paymentMethod || "Cash",
    amountPaid: Number(row.amountPaid) || 0,
    balanceDue: Number(row.balanceDue) || 0,
    status: row.status || "Pending",
    createdAt: row.createdAt,
  };
}

function getSettingsRow() {
  let row = queryOne("SELECT * FROM settings WHERE id = 1");
  if (!row) {
    runSql("INSERT INTO settings (id, dataJson) VALUES (1, ?)", [JSON.stringify(DEFAULT_SETTINGS)]);
    return { _id: "1", ...DEFAULT_SETTINGS };
  }
  return { _id: "1", ...DEFAULT_SETTINGS, ...JSON.parse(row.dataJson || "{}") };
}

function getLocalDateKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function filterInvoicesByDays(daysParam) {
  const all = queryAll("SELECT * FROM invoices ORDER BY createdAt DESC").map(rowToInvoice);
  const days = Number(daysParam);
  if (!Number.isFinite(days) || days <= 0) return all;
  const since = new Date();
  since.setDate(since.getDate() - days);
  return all.filter((inv) => new Date(inv.createdAt) >= since);
}

function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ msg: "No token, authorization denied" });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ msg: "Invalid token" });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ msg: "Forbidden: insufficient permissions" });
    }
    next();
  };
}

async function startDesktopServer({ storageDir, frontendDir, port = 0 }) {
  await initDb(storageDir);

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "15mb" }));

  app.get("/api/health", (req, res) => res.json({ ok: true, mode: "desktop-sqlite" }));

  // ---------- LICENSE & FIRST-RUN SETUP ----------
  app.get("/api/license/status", (req, res) => {
    const lic = queryOne("SELECT * FROM license WHERE id = 1");
    const countRow = queryOne("SELECT COUNT(*) AS cnt FROM users");
    const hasAdmin = Boolean(countRow && countRow.cnt > 0);
    const machineId = getMachineId();
    if (!lic) {
      return res.json({ activated: false, hasAdmin, machineId, license: null });
    }
    const expired = lic.expiresAt ? new Date(lic.expiresAt) < new Date() : false;
    const daysRemaining = lic.expiresAt
      ? Math.ceil((new Date(lic.expiresAt).getTime() - Date.now()) / 86400000)
      : null;
    res.json({
      activated: !expired,
      expired,
      hasAdmin,
      machineId,
      license: {
        maskedKey: maskKey(lic.licenseKey),
        shopName: lic.shopName,
        plan: lic.plan,
        machineLocked: String(lic.licenseKey || "").startsWith("SGZ2-"),
        expiresAt: lic.expiresAt,
        daysRemaining,
        activatedAt: lic.activatedAt,
      },
    });
  });

  app.post("/api/license/activate", async (req, res) => {
    try {
      const {
        licenseKey,
        shopName = "",
        shopGstin = "",
        shopAddress = "",
        shopPhone = "",
        whiteLabel = false,
        adminName,
        adminEmail,
        adminPassword,
      } = req.body || {};
      const check = verifyLicenseKey(licenseKey);
      if (!check.valid) {
        return res.status(400).json({ msg: check.msg });
      }

      const countRow = queryOne("SELECT COUNT(*) AS cnt FROM users");
      const hasAdmin = Boolean(countRow && countRow.cnt > 0);

      let authPayload = null;
      if (!hasAdmin) {
        const cleanName = String(adminName || "").trim();
        const cleanEmail = String(adminEmail || "").trim().toLowerCase();
        const pwd = String(adminPassword || "");
        if (!cleanName || !cleanEmail || pwd.length < 6) {
          return res.status(400).json({
            msg: "Admin name, email, and password (min 6 characters) are required for initial setup",
          });
        }
        const hashed = await bcrypt.hash(pwd, 10);
        const userId = newId();
        runSql("INSERT INTO users (_id, name, email, password, role) VALUES (?, ?, ?, ?, ?)", [
          userId,
          cleanName,
          cleanEmail,
          hashed,
          "admin",
        ]);
        const token = jwt.sign({ id: userId, role: "admin" }, JWT_SECRET, { expiresIn: "7d" });
        authPayload = {
          token,
          user: { id: userId, name: cleanName, email: cleanEmail, role: "admin" },
        };
      }

      const cleanShop = String(shopName || "").trim();
      const currentSettings = getSettingsRow();
      const nextSettings = {
        ...currentSettings,
        ...(cleanShop ? { businessName: cleanShop } : {}),
        ...(shopGstin ? { gstNumber: String(shopGstin).trim().toUpperCase() } : {}),
        ...(shopAddress ? { address: String(shopAddress).trim() } : {}),
        ...(shopPhone ? { phone: String(shopPhone).trim() } : {}),
        whiteLabel: Boolean(whiteLabel),
      };
      delete nextSettings._id;
      runSql("INSERT OR REPLACE INTO settings (id, dataJson) VALUES (1, ?)", [
        JSON.stringify(nextSettings),
      ]);

      const activatedAt = new Date().toISOString();
      runSql(
        "INSERT OR REPLACE INTO license (id, licenseKey, shopName, plan, expiresAt, activatedAt) VALUES (1, ?, ?, ?, ?, ?)",
        [check.key, cleanShop, check.plan, check.expiresAt, activatedAt]
      );

      res.json({
        msg: "Software activated successfully",
        license: {
          maskedKey: maskKey(check.key),
          shopName: cleanShop,
          plan: check.plan,
          expiresAt: check.expiresAt,
          activatedAt,
        },
        ...(authPayload || {}),
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ---------- AUTH ----------
  app.post("/api/auth/register", async (req, res) => {
    try {
      const name = req.body.name?.trim();
      const email = req.body.email?.trim().toLowerCase();
      const password = req.body.password;
      if (!name || !email || !password) {
        return res.status(400).json({ msg: "Name, email, and password are required" });
      }
      if (password.length < 6) {
        return res.status(400).json({ msg: "Password must be at least 6 characters" });
      }
      if (queryOne("SELECT _id FROM users WHERE email = ?", [email])) {
        return res.status(400).json({ msg: "User already exists" });
      }
      const countRow = queryOne("SELECT COUNT(*) AS cnt FROM users");
      const role = !countRow || countRow.cnt === 0 ? "admin" : "staff";
      const hashed = await bcrypt.hash(password, 10);
      const id = newId();
      runSql("INSERT INTO users (_id, name, email, password, role) VALUES (?, ?, ?, ?, ?)", [
        id,
        name,
        email,
        hashed,
        role,
      ]);
      const token = jwt.sign({ id, role }, JWT_SECRET, { expiresIn: "7d" });
      res.status(201).json({
        msg: "User registered successfully",
        token,
        user: { id, name, email, role },
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const email = req.body.email?.trim().toLowerCase();
      const password = req.body.password;
      if (!email || !password) {
        return res.status(400).json({ msg: "Email and password are required" });
      }
      let user = queryOne("SELECT * FROM users WHERE email = ?", [email]);
      if (!user) {
        const countRow = queryOne("SELECT COUNT(*) AS cnt FROM users");
        if ((!countRow || countRow.cnt === 0) && email === "demo@softgenz.com" && password === "demo123") {
          const hashed = await bcrypt.hash("demo123", 10);
          const id = newId();
          runSql("INSERT INTO users (_id, name, email, password, role) VALUES (?, ?, ?, ?, ?)", [
            id,
            "Admin",
            email,
            hashed,
            "admin",
          ]);
          user = queryOne("SELECT * FROM users WHERE _id = ?", [id]);
        }
      }
      if (!user) return res.status(400).json({ msg: "Invalid credentials" });
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) return res.status(400).json({ msg: "Invalid credentials" });

      const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
      res.json({
        token,
        user: { id: user._id, name: user.name, email: user.email, role: user.role },
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/auth/me", authMiddleware, (req, res) => {
    const user = queryOne("SELECT _id, name, email, role FROM users WHERE _id = ?", [req.user.id]);
    if (!user) return res.status(404).json({ msg: "User not found" });
    res.json({ id: user._id, name: user.name, email: user.email, role: user.role });
  });

  app.post("/api/auth/change-password", authMiddleware, async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;
      if (!currentPassword || !newPassword || newPassword.length < 6) {
        return res.status(400).json({ msg: "Valid current password and new password (min 6 chars) required" });
      }
      const user = queryOne("SELECT * FROM users WHERE _id = ?", [req.user.id]);
      if (!user) return res.status(404).json({ msg: "User not found" });
      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) return res.status(400).json({ msg: "Current password is incorrect" });
      const hashed = await bcrypt.hash(newPassword, 10);
      runSql("UPDATE users SET password = ? WHERE _id = ?", [hashed, user._id]);
      res.json({ msg: "Password updated successfully" });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/auth/users", authMiddleware, requireRole("admin"), (req, res) => {
    const users = queryAll("SELECT _id, name, email, role FROM users ORDER BY rowid ASC");
    res.json(users);
  });

  app.post("/api/auth/users", authMiddleware, requireRole("admin"), async (req, res) => {
    try {
      const name = req.body.name?.trim();
      const email = req.body.email?.trim().toLowerCase();
      const password = req.body.password;
      const role = req.body.role === "admin" ? "admin" : "staff";
      if (!name || !email || !password || password.length < 6) {
        return res.status(400).json({ msg: "Name, email, and password (min 6 chars) required" });
      }
      if (queryOne("SELECT _id FROM users WHERE email = ?", [email])) {
        return res.status(400).json({ msg: "User already exists" });
      }
      const hashed = await bcrypt.hash(password, 10);
      const id = newId();
      runSql("INSERT INTO users (_id, name, email, password, role) VALUES (?, ?, ?, ?, ?)", [
        id,
        name,
        email,
        hashed,
        role,
      ]);
      res.status(201).json({ _id: id, name, email, role });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete("/api/auth/users/:id", authMiddleware, requireRole("admin"), (req, res) => {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ msg: "Cannot delete your own account" });
    }
    const existing = queryOne("SELECT _id FROM users WHERE _id = ?", [req.params.id]);
    if (!existing) return res.status(404).json({ msg: "User not found" });
    runSql("DELETE FROM users WHERE _id = ?", [req.params.id]);
    res.json({ msg: "User deleted" });
  });

  // ---------- CUSTOMERS ----------
  app.post("/api/customers", authMiddleware, (req, res) => {
    try {
      if (!req.body.name || !req.body.phone) {
        return res.status(400).json({ msg: "Customer name and phone are required" });
      }
      const id = newId();
      const createdAt = new Date().toISOString();
      runSql(
        "INSERT INTO customers (_id, name, phone, email, address, gstNumber, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [
          id,
          String(req.body.name).trim(),
          String(req.body.phone).trim(),
          String(req.body.email || "").trim(),
          String(req.body.address || "").trim(),
          String(req.body.gstNumber || "").trim(),
          createdAt,
        ]
      );
      res.status(201).json(queryOne("SELECT * FROM customers WHERE _id = ?", [id]));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/customers", authMiddleware, (req, res) => {
    res.json(queryAll("SELECT * FROM customers ORDER BY createdAt DESC"));
  });

  app.put("/api/customers/:id", authMiddleware, (req, res) => {
    const existing = queryOne("SELECT * FROM customers WHERE _id = ?", [req.params.id]);
    if (!existing) return res.status(404).json({ msg: "Customer not found" });
    runSql(
      "UPDATE customers SET name = ?, phone = ?, email = ?, address = ?, gstNumber = ? WHERE _id = ?",
      [
        req.body.name !== undefined ? String(req.body.name).trim() : existing.name,
        req.body.phone !== undefined ? String(req.body.phone).trim() : existing.phone,
        req.body.email !== undefined ? String(req.body.email).trim() : existing.email,
        req.body.address !== undefined ? String(req.body.address).trim() : existing.address,
        req.body.gstNumber !== undefined ? String(req.body.gstNumber).trim() : existing.gstNumber,
        req.params.id,
      ]
    );
    res.json(queryOne("SELECT * FROM customers WHERE _id = ?", [req.params.id]));
  });

  app.delete("/api/customers/:id", authMiddleware, (req, res) => {
    const existing = queryOne("SELECT _id FROM customers WHERE _id = ?", [req.params.id]);
    if (!existing) return res.status(404).json({ msg: "Customer not found" });
    runSql("DELETE FROM customers WHERE _id = ?", [req.params.id]);
    res.json({ message: "Customer deleted" });
  });

  // ---------- PRODUCTS ----------
  app.post("/api/products/bulk", authMiddleware, (req, res) => {
    try {
      const items = Array.isArray(req.body?.items) ? req.body.items : [];
      if (items.length === 0) {
        return res.status(400).json({ msg: "No products provided for import" });
      }
      let created = 0;
      let skipped = 0;
      const now = new Date().toISOString();
      for (const raw of items.slice(0, 1000)) {
        const name = String(raw.name || "").trim();
        const price = Number(raw.price);
        if (!name || !Number.isFinite(price) || price < 0) {
          skipped += 1;
          continue;
        }
        const cleanBarcode = raw.barcode && String(raw.barcode).trim() ? String(raw.barcode).trim() : null;
        if (cleanBarcode && queryOne("SELECT _id FROM products WHERE barcode = ?", [cleanBarcode])) {
          skipped += 1;
          continue;
        }
        runSql(
          `INSERT INTO products (_id, name, barcode, hsnCode, category, unit, batchNumber, expiryDate, costPrice, price, gstPercent, stock, lowStockThreshold, createdAt)
           VALUES (?, ?, ?, '', ?, ?, '', ?, ?, ?, ?, ?, ?, ?)`,
          [
            newId(),
            name,
            cleanBarcode,
            String(raw.category || "General").trim() || "General",
            String(raw.unit || "pcs").trim() || "pcs",
            raw.expiryDate ? new Date(raw.expiryDate).toISOString() : null,
            Math.max(0, Number(raw.costPrice) || 0),
            price,
            Math.max(0, Number(raw.gstPercent) || 0),
            Math.max(0, Number(raw.stock) || 0),
            Math.max(0, Number(raw.lowStockThreshold) || 10),
            now,
          ],
          false
        );
        created += 1;
      }
      saveDb();
      res.status(201).json({ created, skipped });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/products", authMiddleware, (req, res) => {
    try {
      const {
        name,
        barcode,
        hsnCode = "",
        category = "General",
        unit = "pcs",
        batchNumber = "",
        expiryDate = null,
        costPrice = 0,
        price,
        gstPercent = 0,
        stock = 0,
        lowStockThreshold = 10,
      } = req.body;
      if (!name || price === undefined || Number(price) < 0 || Number(gstPercent) < 0 || Number(stock) < 0) {
        return res.status(400).json({ msg: "Valid product name, price, GST, and stock are required" });
      }
      const cleanBarcode = barcode && String(barcode).trim() ? String(barcode).trim() : null;
      if (cleanBarcode) {
        const existing = queryOne("SELECT name FROM products WHERE barcode = ?", [cleanBarcode]);
        if (existing) {
          return res.status(400).json({ msg: `Barcode "${cleanBarcode}" is already assigned to ${existing.name}` });
        }
      }
      const id = newId();
      const createdAt = new Date().toISOString();
      runSql(
        `INSERT INTO products (_id, name, barcode, hsnCode, category, unit, batchNumber, expiryDate, costPrice, price, gstPercent, stock, lowStockThreshold, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          String(name).trim(),
          cleanBarcode,
          String(hsnCode || "").trim(),
          String(category || "General").trim() || "General",
          String(unit || "pcs").trim() || "pcs",
          String(batchNumber || "").trim(),
          expiryDate ? new Date(expiryDate).toISOString() : null,
          Math.max(0, Number(costPrice) || 0),
          Number(price),
          Number(gstPercent),
          Number(stock),
          Math.max(0, Number(lowStockThreshold) || 10),
          createdAt,
        ]
      );
      res.status(201).json(rowToProduct(queryOne("SELECT * FROM products WHERE _id = ?", [id])));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/products", authMiddleware, (req, res) => {
    const all = queryAll("SELECT * FROM products ORDER BY rowid DESC").map(rowToProduct);
    if (req.query.page) {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
      let filtered = all;
      if (req.query.category && req.query.category !== "All") {
        filtered = filtered.filter((p) => p.category === req.query.category);
      }
      if (req.query.search && req.query.search.trim()) {
        const q = req.query.search.trim().toLowerCase();
        filtered = filtered.filter(
          (p) =>
            (p.name || "").toLowerCase().includes(q) ||
            (p.barcode || "").toLowerCase().includes(q) ||
            (p.batchNumber || "").toLowerCase().includes(q)
        );
      }
      const total = filtered.length;
      const items = filtered.slice((page - 1) * limit, page * limit);
      return res.json({ items, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) });
    }
    res.json(all);
  });

  app.get("/api/products/barcode/:code", authMiddleware, (req, res) => {
    const code = String(req.params.code || "").trim();
    const row = queryOne("SELECT * FROM products WHERE barcode = ?", [code]);
    if (!row) return res.status(404).json({ msg: "Product not found for barcode" });
    res.json(rowToProduct(row));
  });

  app.put("/api/products/:id", authMiddleware, (req, res) => {
    try {
      const existing = queryOne("SELECT * FROM products WHERE _id = ?", [req.params.id]);
      if (!existing) return res.status(404).json({ msg: "Product not found" });

      const {
        name,
        barcode,
        hsnCode,
        category,
        unit,
        batchNumber,
        expiryDate,
        costPrice,
        price,
        gstPercent,
        stock,
        lowStockThreshold,
      } = req.body;
      const cleanBarcode = barcode && String(barcode).trim() ? String(barcode).trim() : null;
      if (cleanBarcode) {
        const dup = queryOne("SELECT name FROM products WHERE barcode = ? AND _id != ?", [
          cleanBarcode,
          req.params.id,
        ]);
        if (dup) {
          return res.status(400).json({ msg: `Barcode "${cleanBarcode}" is already assigned to ${dup.name}` });
        }
      }

      runSql(
        `UPDATE products SET name=?, barcode=?, hsnCode=?, category=?, unit=?, batchNumber=?, expiryDate=?, costPrice=?, price=?, gstPercent=?, stock=?, lowStockThreshold=? WHERE _id=?`,
        [
          name !== undefined ? String(name).trim() : existing.name,
          barcode !== undefined ? cleanBarcode : existing.barcode,
          hsnCode !== undefined ? String(hsnCode || "").trim() : existing.hsnCode,
          category !== undefined ? String(category).trim() || "General" : existing.category,
          unit !== undefined ? String(unit).trim() || "pcs" : existing.unit,
          batchNumber !== undefined ? String(batchNumber || "").trim() : existing.batchNumber,
          expiryDate !== undefined ? (expiryDate ? new Date(expiryDate).toISOString() : null) : existing.expiryDate,
          costPrice !== undefined ? Math.max(0, Number(costPrice) || 0) : existing.costPrice,
          price !== undefined ? Number(price) : existing.price,
          gstPercent !== undefined ? Number(gstPercent) : existing.gstPercent,
          stock !== undefined ? Number(stock) : existing.stock,
          lowStockThreshold !== undefined ? Math.max(0, Number(lowStockThreshold) || 10) : existing.lowStockThreshold,
          req.params.id,
        ]
      );
      res.json(rowToProduct(queryOne("SELECT * FROM products WHERE _id = ?", [req.params.id])));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete("/api/products/:id", authMiddleware, (req, res) => {
    const existing = queryOne("SELECT _id FROM products WHERE _id = ?", [req.params.id]);
    if (!existing) return res.status(404).json({ msg: "Product not found" });
    runSql("DELETE FROM products WHERE _id = ?", [req.params.id]);
    res.json({ message: "Product deleted" });
  });

  // ---------- INVOICES ----------
  app.post("/api/invoices", authMiddleware, (req, res) => {
    try {
      const { customerId, items, status, discountPercent = 0, paymentMethod = "Cash", amountPaid, notes = "" } = req.body;
      const validStatus = ["Paid", "Pending", "Overdue"].includes(status) ? status : "Pending";
      const validPayment = ["Cash", "UPI", "Card", "Credit"].includes(paymentMethod) ? paymentMethod : "Cash";
      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ msg: "At least one item is required" });
      }

      let customerData = { name: "Walk-in Customer", phone: "", gstNumber: "" };
      if (customerId && customerId !== "walk-in") {
        const customer = queryOne("SELECT * FROM customers WHERE _id = ?", [customerId]);
        if (!customer) return res.status(400).json({ msg: "Customer not found" });
        customerData = {
          _id: customer._id,
          name: customer.name,
          phone: customer.phone,
          gstNumber: customer.gstNumber,
        };
      }

      const qtyByProduct = new Map();
      for (const item of items) {
        const qty = Number(item.quantity);
        if (!item.productId || !Number.isFinite(qty) || qty <= 0) {
          return res.status(400).json({ msg: "Each item must have a valid product and positive quantity" });
        }
        const key = String(item.productId);
        qtyByProduct.set(key, (qtyByProduct.get(key) || 0) + qty);
      }

      const productsMap = new Map();
      for (const [productId, totalQty] of qtyByProduct.entries()) {
        const product = rowToProduct(queryOne("SELECT * FROM products WHERE _id = ?", [productId]));
        if (!product) return res.status(400).json({ msg: "Product not found" });
        if (product.stock < totalQty) {
          return res.status(400).json({ msg: `Insufficient stock for ${product.name}` });
        }
        productsMap.set(productId, product);
      }

      for (const [productId, totalQty] of qtyByProduct.entries()) {
        runSql("UPDATE products SET stock = stock - ? WHERE _id = ?", [totalQty, productId], false);
      }

      let subTotal = 0;
      let gstTotal = 0;
      const finalItems = items.map((item) => {
        const product = productsMap.get(String(item.productId));
        const qty = Number(item.quantity);
        const amount = product.price * qty;
        const gst = (amount * (product.gstPercent || 0)) / 100;
        const total = amount + gst;
        subTotal += amount;
        gstTotal += gst;
        return {
          productId: product._id,
          name: product.name,
          hsnCode: product.hsnCode || "",
          costPrice: product.costPrice || 0,
          price: product.price,
          quantity: qty,
          gstPercent: product.gstPercent || 0,
          total,
        };
      });

      const discPct = Math.min(100, Math.max(0, Number(discountPercent) || 0));
      const discountAmount = (subTotal * discPct) / 100;
      const grandTotal = Math.max(0, subTotal - discountAmount + gstTotal);
      const paid = validStatus === "Paid" ? grandTotal : Math.min(grandTotal, Math.max(0, Number(amountPaid) || 0));
      const balanceDue = Math.max(0, grandTotal - paid);

      const settings = getSettingsRow();
      const prefix = settings.invoicePrefix ? String(settings.invoicePrefix).trim() : "INV-";
      const dateKey = getLocalDateKey();
      const counterRow = queryOne("SELECT seq FROM counters WHERE id = ?", [dateKey]);
      const nextSeq = (counterRow?.seq || 0) + 1;
      runSql("INSERT OR REPLACE INTO counters (id, seq) VALUES (?, ?)", [dateKey, nextSeq], false);

      const id = newId();
      const createdAt = new Date().toISOString();
      const finalStatus = balanceDue === 0 && validStatus === "Pending" ? "Paid" : validStatus;

      runSql(
        `INSERT INTO invoices (_id, invoiceNumber, customerJson, itemsJson, subTotal, discountPercent, discountAmount, gstTotal, grandTotal, notes, paymentMethod, amountPaid, balanceDue, status, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          `${prefix}${nextSeq}`,
          JSON.stringify(customerData),
          JSON.stringify(finalItems),
          subTotal,
          discPct,
          discountAmount,
          gstTotal,
          grandTotal,
          String(notes || "").trim(),
          validPayment,
          paid,
          balanceDue,
          finalStatus,
          createdAt,
        ]
      );

      res.status(201).json(rowToInvoice(queryOne("SELECT * FROM invoices WHERE _id = ?", [id])));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/invoices", authMiddleware, (req, res) => {
    const all = queryAll("SELECT * FROM invoices ORDER BY createdAt DESC").map(rowToInvoice);
    if (req.query.page) {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
      let filtered = all;
      if (req.query.status && req.query.status !== "All") {
        filtered = filtered.filter((inv) => inv.status === req.query.status);
      }
      if (req.query.search && req.query.search.trim()) {
        const q = req.query.search.trim().toLowerCase();
        filtered = filtered.filter(
          (inv) =>
            (inv.invoiceNumber || "").toLowerCase().includes(q) ||
            (inv.customer?.name || "").toLowerCase().includes(q)
        );
      }
      const total = filtered.length;
      const items = filtered.slice((page - 1) * limit, page * limit);
      return res.json({ items, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) });
    }
    res.json(all);
  });

  app.get("/api/invoices/:id", authMiddleware, (req, res) => {
    const row = queryOne("SELECT * FROM invoices WHERE _id = ?", [req.params.id]);
    if (!row) return res.status(404).json({ msg: "Invoice not found" });
    res.json(rowToInvoice(row));
  });

  app.get("/api/invoices/:id/pdf", authMiddleware, async (req, res) => {
    try {
      const row = queryOne("SELECT * FROM invoices WHERE _id = ?", [req.params.id]);
      if (!row) return res.status(404).json({ msg: "Invoice not found" });
      await generateInvoicePDF(rowToInvoice(row), res, getSettingsRow());
    } catch (err) {
      if (!res.headersSent) res.status(500).json({ error: err.message });
    }
  });

  app.put("/api/invoices/:id/status", authMiddleware, (req, res) => {
    const { status } = req.body;
    if (!["Paid", "Pending", "Overdue", "Returned"].includes(status)) {
      return res.status(400).json({ msg: "Invalid status value" });
    }
    const row = queryOne("SELECT * FROM invoices WHERE _id = ?", [req.params.id]);
    if (!row) return res.status(404).json({ msg: "Invoice not found" });
    runSql("UPDATE invoices SET status = ? WHERE _id = ?", [status, req.params.id]);
    res.json(rowToInvoice(queryOne("SELECT * FROM invoices WHERE _id = ?", [req.params.id])));
  });

  app.post("/api/invoices/:id/return", authMiddleware, (req, res) => {
    const row = queryOne("SELECT * FROM invoices WHERE _id = ?", [req.params.id]);
    if (!row) return res.status(404).json({ msg: "Invoice not found" });
    const inv = rowToInvoice(row);
    if (inv.status === "Returned") {
      return res.status(400).json({ msg: "Invoice is already marked as Returned" });
    }
    for (const item of inv.items || []) {
      if (item.productId && item.quantity > 0) {
        runSql("UPDATE products SET stock = stock + ? WHERE _id = ?", [item.quantity, item.productId], false);
      }
    }
    runSql("UPDATE invoices SET status = 'Returned' WHERE _id = ?", [req.params.id]);
    res.json(rowToInvoice(queryOne("SELECT * FROM invoices WHERE _id = ?", [req.params.id])));
  });

  app.post("/api/invoices/:id/payment", authMiddleware, (req, res) => {
    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ msg: "Valid positive payment amount is required" });
    }
    const row = queryOne("SELECT * FROM invoices WHERE _id = ?", [req.params.id]);
    if (!row) return res.status(404).json({ msg: "Invoice not found" });
    const inv = rowToInvoice(row);
    if (inv.status === "Returned") {
      return res.status(400).json({ msg: "Cannot record payment on a returned invoice" });
    }
    const nextPaid = Math.min(inv.grandTotal, (inv.amountPaid || 0) + amount);
    let nextBalance = Math.max(0, inv.grandTotal - nextPaid);
    let nextStatus = inv.status;
    if (nextBalance <= 0.01) {
      nextBalance = 0;
      nextStatus = "Paid";
    }
    const nextMethod = ["Cash", "UPI", "Card", "Credit"].includes(req.body.paymentMethod)
      ? req.body.paymentMethod
      : inv.paymentMethod;

    runSql("UPDATE invoices SET amountPaid = ?, balanceDue = ?, status = ?, paymentMethod = ? WHERE _id = ?", [
      nextPaid,
      nextBalance,
      nextStatus,
      nextMethod,
      req.params.id,
    ]);
    res.json(rowToInvoice(queryOne("SELECT * FROM invoices WHERE _id = ?", [req.params.id])));
  });

  app.delete("/api/invoices/:id", authMiddleware, requireRole("admin"), (req, res) => {
    const row = queryOne("SELECT _id FROM invoices WHERE _id = ?", [req.params.id]);
    if (!row) return res.status(404).json({ msg: "Invoice not found" });
    runSql("DELETE FROM invoices WHERE _id = ?", [req.params.id]);
    res.json({ msg: "Invoice deleted" });
  });

  // ---------- REPORTS ----------
  app.get("/api/reports/daily", authMiddleware, (req, res) => {
    const invoices = filterInvoicesByDays(req.query.days);
    const map = new Map();
    for (const inv of invoices) {
      const key = String(inv.createdAt).slice(0, 10);
      const prev = map.get(key) || { _id: key, total: 0, count: 0 };
      prev.total += inv.grandTotal || 0;
      prev.count += 1;
      map.set(key, prev);
    }
    res.json(Array.from(map.values()).sort((a, b) => a._id.localeCompare(b._id)));
  });

  app.get("/api/reports/monthly", authMiddleware, (req, res) => {
    const invoices = filterInvoicesByDays(req.query.days);
    const map = new Map();
    for (const inv of invoices) {
      const key = String(inv.createdAt).slice(0, 7);
      const prev = map.get(key) || { _id: key, total: 0 };
      prev.total += inv.grandTotal || 0;
      map.set(key, prev);
    }
    res.json(Array.from(map.values()).sort((a, b) => a._id.localeCompare(b._id)));
  });

  app.get("/api/reports/top-products", authMiddleware, (req, res) => {
    const invoices = filterInvoicesByDays(req.query.days);
    const map = new Map();
    for (const inv of invoices) {
      for (const item of inv.items || []) {
        const key = item.name || "Unknown";
        const prev = map.get(key) || { _id: key, qty: 0, revenue: 0 };
        prev.qty += item.quantity || 0;
        prev.revenue += item.total || 0;
        map.set(key, prev);
      }
    }
    res.json(Array.from(map.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 5));
  });

  app.get("/api/reports/payment-summary", authMiddleware, (req, res) => {
    const invoices = filterInvoicesByDays(req.query.days).filter((i) => i.status !== "Returned");
    const map = new Map();
    for (const inv of invoices) {
      const key = inv.paymentMethod || "Cash";
      const prev = map.get(key) || { _id: key, total: 0, count: 0 };
      prev.total += inv.grandTotal || 0;
      prev.count += 1;
      map.set(key, prev);
    }
    res.json(Array.from(map.values()).sort((a, b) => b.total - a.total));
  });

  app.get("/api/reports/profit-summary", authMiddleware, (req, res) => {
    const invoices = filterInvoicesByDays(req.query.days).filter((i) => i.status !== "Returned");
    let revenue = 0;
    let cost = 0;
    for (const inv of invoices) {
      revenue += inv.grandTotal || 0;
      for (const item of inv.items || []) {
        cost += (item.costPrice || 0) * (item.quantity || 0);
      }
    }
    const profit = revenue - cost;
    const marginPercent = revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : 0;
    res.json({ revenue, cost, profit, marginPercent });
  });

  app.get("/api/reports/overview", authMiddleware, (req, res) => {
    const invoices = filterInvoicesByDays(req.query.days);
    const products = queryAll("SELECT _id, category FROM products");
    const categoryByProdId = new Map(products.map((p) => [String(p._id), p.category || "General"]));

    let revenue = 0;
    let cost = 0;
    let gstCollected = 0;
    let discountTotal = 0;
    let pendingDue = 0;
    let activeCount = 0;
    let returnedCount = 0;
    const categoryMap = new Map();
    const customerMap = new Map();
    const productMap = new Map();

    for (const inv of invoices) {
      if (inv.status === "Returned") {
        returnedCount += 1;
        continue;
      }
      activeCount += 1;
      revenue += inv.grandTotal || 0;
      gstCollected += inv.gstTotal || 0;
      discountTotal += inv.discountAmount || 0;
      if (inv.status === "Pending" || inv.status === "Overdue") {
        pendingDue += inv.balanceDue ?? Math.max(0, (inv.grandTotal || 0) - (inv.amountPaid || 0));
      }

      const custName = inv.customer?.name || "Walk-in Customer";
      const custKey = inv.customer?._id ? String(inv.customer._id) : custName;
      const existingCust = customerMap.get(custKey) || {
        name: custName,
        phone: inv.customer?.phone || "",
        total: 0,
        count: 0,
      };
      existingCust.total += inv.grandTotal || 0;
      existingCust.count += 1;
      customerMap.set(custKey, existingCust);

      for (const item of inv.items || []) {
        const itemCost = (item.costPrice || 0) * (item.quantity || 0);
        cost += itemCost;

        const cat = categoryByProdId.get(String(item.productId)) || "General";
        const prevCat = categoryMap.get(cat) || { name: cat, total: 0, qty: 0 };
        prevCat.total += item.total || 0;
        prevCat.qty += item.quantity || 0;
        categoryMap.set(cat, prevCat);

        const pName = item.name || "Unknown";
        const prevProd = productMap.get(pName) || { name: pName, qty: 0, revenue: 0, profit: 0 };
        prevProd.qty += item.quantity || 0;
        prevProd.revenue += item.total || 0;
        prevProd.profit += (item.total || 0) - itemCost;
        productMap.set(pName, prevProd);
      }
    }

    const profit = revenue - cost;
    const marginPercent = revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : 0;
    const avgInvoice = activeCount > 0 ? Math.round(revenue / activeCount) : 0;

    res.json({
      kpis: {
        revenue,
        cost,
        profit,
        marginPercent,
        gstCollected,
        discountTotal,
        pendingDue,
        returnedCount,
        invoiceCount: activeCount,
        avgInvoice,
      },
      categorySales: Array.from(categoryMap.values()).sort((a, b) => b.total - a.total),
      topCustomers: Array.from(customerMap.values()).sort((a, b) => b.total - a.total).slice(0, 5),
      topProductsDetailed: Array.from(productMap.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 6),
    });
  });

  // ---------- SETTINGS & BACKUP RESTORE ----------
  app.get("/api/settings", authMiddleware, (req, res) => {
    res.json(getSettingsRow());
  });

  app.get("/api/settings/db-backup", authMiddleware, requireRole("admin"), (req, res) => {
    try {
      saveDb();
      const dbPath = getDbPath();
      const dateStr = new Date().toISOString().slice(0, 10);
      res.download(dbPath, `softgenz-backup-${dateStr}.db`);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/settings/auto-backup", authMiddleware, requireRole("admin"), (req, res) => {
    res.json(getAutoBackupConfig());
  });

  app.post("/api/settings/auto-backup", authMiddleware, requireRole("admin"), (req, res) => {
    try {
      if (req.body?.syncNow) {
        saveDb();
        return res.json(getAutoBackupConfig());
      }
      const next = setAutoBackupFolder(req.body?.backupFolder || "");
      res.json(next);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/settings/db-restore", authMiddleware, requireRole("admin"), (req, res) => {
    try {
      restoreDbFromFile(req.body?.filePath);
      res.json({ msg: "SQLite database restored successfully" });
    } catch (err) {
      res.status(400).json({ msg: err.message || "Failed to restore .db file" });
    }
  });

  app.post("/api/settings", authMiddleware, requireRole("admin"), (req, res) => {
    const current = getSettingsRow();
    const next = { ...current, ...req.body };
    delete next._id;
    runSql("INSERT OR REPLACE INTO settings (id, dataJson) VALUES (1, ?)", [JSON.stringify(next)]);
    res.json(getSettingsRow());
  });

  app.post("/api/settings/restore", authMiddleware, requireRole("admin"), (req, res) => {
    try {
      const { settings, products, customers, invoices } = req.body || {};
      const summary = { products: 0, customers: 0, invoices: 0, settings: false };

      if (settings && typeof settings === "object") {
        const clean = { ...settings };
        delete clean._id;
        delete clean.__v;
        runSql("INSERT OR REPLACE INTO settings (id, dataJson) VALUES (1, ?)", [JSON.stringify(clean)], false);
        summary.settings = true;
      }
      if (Array.isArray(products)) {
        for (const p of products) {
          const id = p._id || newId();
          runSql(
            `INSERT OR REPLACE INTO products (_id, name, barcode, hsnCode, category, unit, batchNumber, expiryDate, costPrice, price, gstPercent, stock, lowStockThreshold, createdAt)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              id,
              p.name || "Product",
              p.barcode || null,
              p.hsnCode || "",
              p.category || "General",
              p.unit || "pcs",
              p.batchNumber || "",
              p.expiryDate || null,
              Number(p.costPrice) || 0,
              Number(p.price) || 0,
              Number(p.gstPercent) || 0,
              Number(p.stock) || 0,
              Number(p.lowStockThreshold) || 10,
              p.createdAt || new Date().toISOString(),
            ],
            false
          );
        }
        summary.products = products.length;
      }
      if (Array.isArray(customers)) {
        for (const c of customers) {
          const id = c._id || newId();
          runSql(
            `INSERT OR REPLACE INTO customers (_id, name, phone, email, address, gstNumber, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
              id,
              c.name || "Customer",
              c.phone || "",
              c.email || "",
              c.address || "",
              c.gstNumber || "",
              c.createdAt || new Date().toISOString(),
            ],
            false
          );
        }
        summary.customers = customers.length;
      }
      if (Array.isArray(invoices)) {
        for (const inv of invoices) {
          const id = inv._id || newId();
          runSql(
            `INSERT OR REPLACE INTO invoices (_id, invoiceNumber, customerJson, itemsJson, subTotal, discountPercent, discountAmount, gstTotal, grandTotal, notes, paymentMethod, amountPaid, balanceDue, status, createdAt)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              id,
              inv.invoiceNumber || "INV-1",
              JSON.stringify(inv.customer || {}),
              JSON.stringify(inv.items || []),
              Number(inv.subTotal) || 0,
              Number(inv.discountPercent) || 0,
              Number(inv.discountAmount) || 0,
              Number(inv.gstTotal) || 0,
              Number(inv.grandTotal) || 0,
              inv.notes || "",
              inv.paymentMethod || "Cash",
              Number(inv.amountPaid) || 0,
              Number(inv.balanceDue) || 0,
              inv.status || "Pending",
              inv.createdAt || new Date().toISOString(),
            ],
            false
          );
        }
        summary.invoices = invoices.length;
      }
      saveDb();
      res.json({ msg: "Backup restored successfully", summary });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ---------- STATIC FRONTEND ----------
  app.use(express.static(frontendDir));
  app.get("*", (req, res) => {
    res.sendFile(path.join(frontendDir, "index.html"));
  });

  return new Promise((resolve) => {
    const server = app.listen(port, "127.0.0.1", () => {
      resolve({ server, port: server.address().port });
    });
  });
}

module.exports = { startDesktopServer };

