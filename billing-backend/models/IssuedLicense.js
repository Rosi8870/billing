const mongoose = require("mongoose");

const issuedLicenseSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    shopName: { type: String, default: "Unassigned Shop" },
    customerPhone: { type: String, default: "" },
    shopGstin: { type: String, default: "" },
    shopAddress: { type: String, default: "" },
    machineId: { type: String, default: "" },
    whiteLabel: { type: Boolean, default: false },
    remoteId: { type: String, default: "" },
    installedAt: { type: Date, default: Date.now },
    amcExpiresAt: { type: Date, default: null },
    supportNotes: { type: String, default: "" },
    notes: { type: String, default: "" },
    plan: { type: String, required: true },
    planCode: { type: String, required: true },
    amountPaid: { type: Number, default: 0 },
    currency: { type: String, enum: ["INR", "USD"], default: "INR" },
    paymentStatus: { type: String, enum: ["Paid", "Pending", "Free"], default: "Paid" },
    status: { type: String, enum: ["Active", "Revoked"], default: "Active" },
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("IssuedLicense", issuedLicenseSchema);
