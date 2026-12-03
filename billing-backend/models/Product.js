const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  name: String,
  barcode: {
    type: String,
    trim: true,
    unique: true,
    sparse: true,
  },
  price: Number,
  gstPercent: Number,
  stock: Number,
});

module.exports = mongoose.model("Product", productSchema);
