const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  name: String,
  barcode: {
    type: String,
    trim: true,
    unique: true,
    sparse: true,
  },
  hsnCode: { type: String, default: "" },
  category: { type: String, default: "General" },
  unit: { type: String, default: "pcs" },
  batchNumber: { type: String, default: "" },
  expiryDate: { type: Date, default: null },
  costPrice: { type: Number, default: 0 },
  price: Number,
  gstPercent: { type: Number, default: 0 },
  stock: Number,
  lowStockThreshold: { type: Number, default: 10 },
});

module.exports = mongoose.model("Product", productSchema);
