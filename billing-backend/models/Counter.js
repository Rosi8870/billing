const mongoose = require("mongoose");

const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // e.g. "2026-12-04"
  seq: { type: Number, default: 0 },
});

module.exports = mongoose.model("Counter", counterSchema);

