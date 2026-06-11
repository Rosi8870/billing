const mongoose = require("mongoose");

const settingsSchema = new mongoose.Schema({
  businessName: { type: String, default: "BillPro Inc." },
  address: { type: String, default: "123 Business Street, Tech City" },
  phone: { type: String, default: "+1 234 567 890" },
  email: { type: String, default: "contact@billpro.com" },
  gstNumber: { type: String, default: "GSTIN123456789" },
});

module.exports = mongoose.model("Settings", settingsSchema);
