const express = require("express");
const router = express.Router();
const Product = require("../models/Product");
const auth = require("../middleware/authMiddleware");

router.use(auth);

// BULK IMPORT PRODUCTS
router.post("/bulk", async (req, res) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    if (items.length === 0) {
      return res.status(400).json({ msg: "No products provided for import" });
    }
    let created = 0;
    let skipped = 0;
    for (const raw of items.slice(0, 1000)) {
      const name = String(raw.name || "").trim();
      const price = Number(raw.price);
      if (!name || !Number.isFinite(price) || price < 0) {
        skipped += 1;
        continue;
      }
      const cleanBarcode = raw.barcode && String(raw.barcode).trim() ? String(raw.barcode).trim() : undefined;
      if (cleanBarcode && (await Product.findOne({ barcode: cleanBarcode }))) {
        skipped += 1;
        continue;
      }
      await Product.create({
        name,
        ...(cleanBarcode ? { barcode: cleanBarcode } : {}),
        category: String(raw.category || "General").trim() || "General",
        unit: String(raw.unit || "pcs").trim() || "pcs",
        expiryDate: raw.expiryDate ? new Date(raw.expiryDate) : null,
        costPrice: Math.max(0, Number(raw.costPrice) || 0),
        price,
        gstPercent: Math.max(0, Number(raw.gstPercent) || 0),
        stock: Math.max(0, Number(raw.stock) || 0),
        lowStockThreshold: Math.max(0, Number(raw.lowStockThreshold) || 10),
      });
      created += 1;
    }
    res.status(201).json({ created, skipped });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ADD PRODUCT
router.post("/", async (req, res) => {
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
    const cleanBarcode = barcode && String(barcode).trim() ? String(barcode).trim() : undefined;
    if (cleanBarcode) {
      const existing = await Product.findOne({ barcode: cleanBarcode });
      if (existing) {
        return res.status(400).json({ msg: `Barcode "${cleanBarcode}" is already assigned to ${existing.name}` });
      }
    }
    const product = new Product({
      name,
      ...(cleanBarcode ? { barcode: cleanBarcode } : {}),
      hsnCode: String(hsnCode || "").trim(),
      category: String(category || "General").trim() || "General",
      unit: String(unit || "pcs").trim() || "pcs",
      batchNumber: String(batchNumber || "").trim(),
      expiryDate: expiryDate ? new Date(expiryDate) : null,
      costPrice: Math.max(0, Number(costPrice) || 0),
      price: Number(price),
      gstPercent: Number(gstPercent),
      stock: Number(stock),
      lowStockThreshold: Math.max(0, Number(lowStockThreshold) || 10),
    });
    await product.save();
    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET ALL PRODUCTS (supports optional ?page=&limit=&search=&category=)
router.get("/", async (req, res) => {
  try {
    if (req.query.page) {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
      const filter = {};
      if (req.query.category && req.query.category !== "All") {
        filter.category = req.query.category;
      }
      if (req.query.search && req.query.search.trim()) {
        const regex = new RegExp(req.query.search.trim(), "i");
        filter.$or = [{ name: regex }, { barcode: regex }, { batchNumber: regex }];
      }
      const [items, total] = await Promise.all([
        Product.find(filter)
          .sort({ _id: -1 })
          .skip((page - 1) * limit)
          .limit(limit),
        Product.countDocuments(filter),
      ]);
      return res.json({
        items,
        total,
        page,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      });
    }
    const products = await Product.find();
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// LOOKUP PRODUCT BY BARCODE
router.get("/barcode/:code", async (req, res) => {
  try {
    const code = String(req.params.code || "").trim();
    const product = await Product.findOne({ barcode: code });
    if (!product) return res.status(404).json({ msg: "Product not found for barcode" });
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// UPDATE PRODUCT
router.put("/:id", async (req, res) => {
  try {
    const { name, barcode, hsnCode, category, unit, batchNumber, expiryDate, costPrice, price, gstPercent, stock, lowStockThreshold } = req.body;
    const cleanBarcode = barcode && String(barcode).trim() ? String(barcode).trim() : undefined;

    if (cleanBarcode) {
      const existing = await Product.findOne({ barcode: cleanBarcode, _id: { $ne: req.params.id } });
      if (existing) {
        return res.status(400).json({ msg: `Barcode "${cleanBarcode}" is already assigned to ${existing.name}` });
      }
    }

    const updateDoc = {
      ...(name !== undefined ? { name } : {}),
      ...(hsnCode !== undefined ? { hsnCode: String(hsnCode || "").trim() } : {}),
      ...(category !== undefined ? { category: String(category).trim() || "General" } : {}),
      ...(unit !== undefined ? { unit: String(unit).trim() || "pcs" } : {}),
      ...(batchNumber !== undefined ? { batchNumber: String(batchNumber || "").trim() } : {}),
      ...(expiryDate !== undefined ? { expiryDate: expiryDate ? new Date(expiryDate) : null } : {}),
      ...(costPrice !== undefined ? { costPrice: Math.max(0, Number(costPrice) || 0) } : {}),
      ...(price !== undefined ? { price: Number(price) } : {}),
      ...(gstPercent !== undefined ? { gstPercent: Number(gstPercent) } : {}),
      ...(stock !== undefined ? { stock: Number(stock) } : {}),
      ...(lowStockThreshold !== undefined ? { lowStockThreshold: Math.max(0, Number(lowStockThreshold) || 10) } : {}),
    };

    const updateOp = cleanBarcode
      ? { $set: { ...updateDoc, barcode: cleanBarcode } }
      : { $set: updateDoc, $unset: { barcode: "" } };

    const updated = await Product.findByIdAndUpdate(req.params.id, updateOp, { new: true });
    if (!updated) return res.status(404).json({ msg: "Product not found" });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE PRODUCT
router.delete("/:id", async (req, res) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ msg: "Product not found" });
    res.json({ message: "Product deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
