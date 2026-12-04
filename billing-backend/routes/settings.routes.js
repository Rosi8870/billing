const express = require("express");
const router = express.Router();
const Settings = require("../models/Settings");
const Product = require("../models/Product");
const Customer = require("../models/Customer");
const Invoice = require("../models/Invoice");
const auth = require("../middleware/authMiddleware");

router.use(auth);

router.get("/", async (req, res) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = new Settings();
      await settings.save();
    }
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/", auth.requireRole("admin"), async (req, res) => {
  try {
    const payload = { ...req.body };
    delete payload._id;
    delete payload.__v;

    const settings = await Settings.findOneAndUpdate(
      {},
      { $set: payload },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/restore", auth.requireRole("admin"), async (req, res) => {
  try {
    const { settings, products, customers, invoices } = req.body || {};
    const summary = { products: 0, customers: 0, invoices: 0, settings: false };

    if (settings && typeof settings === "object") {
      const clean = { ...settings };
      delete clean._id;
      delete clean.__v;
      await Settings.findOneAndUpdate(
        {},
        { $set: clean },
        { upsert: true, setDefaultsOnInsert: true }
      );
      summary.settings = true;
    }

    if (Array.isArray(products) && products.length > 0) {
      const ops = products.map((p) => {
        const doc = { ...p };
        const id = doc._id;
        delete doc.__v;
        if (!doc.barcode) delete doc.barcode;
        return id
          ? { updateOne: { filter: { _id: id }, update: { $set: doc }, upsert: true } }
          : { insertOne: { document: doc } };
      });
      await Product.bulkWrite(ops, { ordered: false });
      summary.products = products.length;
    }

    if (Array.isArray(customers) && customers.length > 0) {
      const ops = customers.map((c) => {
        const doc = { ...c };
        const id = doc._id;
        delete doc.__v;
        return id
          ? { updateOne: { filter: { _id: id }, update: { $set: doc }, upsert: true } }
          : { insertOne: { document: doc } };
      });
      await Customer.bulkWrite(ops, { ordered: false });
      summary.customers = customers.length;
    }

    if (Array.isArray(invoices) && invoices.length > 0) {
      const ops = invoices.map((inv) => {
        const doc = { ...inv };
        const id = doc._id;
        delete doc.__v;
        return id
          ? { updateOne: { filter: { _id: id }, update: { $set: doc }, upsert: true } }
          : { insertOne: { document: doc } };
      });
      await Invoice.bulkWrite(ops, { ordered: false });
      summary.invoices = invoices.length;
    }

    res.json({ msg: "Backup restored successfully", summary });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
