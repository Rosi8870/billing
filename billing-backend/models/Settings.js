const mongoose = require("mongoose");

const settingsSchema = new mongoose.Schema({
  businessName: { type: String, default: "SoftGenz" },
  address: { type: String, default: "123 Business Street, Tech City" },
  phone: { type: String, default: "+1 234 567 890" },
  email: { type: String, default: "contact@softgenz.app" },
  gstNumber: { type: String, default: "" },
  invoicePrefix: { type: String, default: "INV-" },
  currencySymbol: { type: String, default: "₹" },
  defaultGstPercent: { type: Number, default: 0 },
  receiptFooter: { type: String, default: "Thank you for your business!" },
  whiteLabel: { type: Boolean, default: false },
  autoPrint: { type: Boolean, default: false },
  silentPrint: { type: Boolean, default: false },
  defaultPaymentMethod: {
    type: String,
    enum: ["Cash", "UPI", "Card", "Credit"],
    default: "Cash",
  },
  defaultBillStatus: {
    type: String,
    enum: ["Paid", "Pending"],
    default: "Paid",
  },
  receiptPaperWidth: {
    type: String,
    enum: ["80mm", "58mm", "A4"],
    default: "80mm",
  },
  hotkeys: {
    focusBarcode: { type: String, default: "F2" },
    openCamera: { type: String, default: "F4" },
    addCustomer: { type: String, default: "F8" },
    holdBill: { type: String, default: "F9" },
    completeBill: { type: String, default: "F10" },
  },
});

module.exports = mongoose.model("Settings", settingsSchema);
