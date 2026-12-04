const mongoose = require("mongoose");

const invoiceSchema = new mongoose.Schema({
  invoiceNumber: { type: String, index: true },
  customer: {
    _id: mongoose.Schema.Types.ObjectId,
    name: String,
    phone: String,
    gstNumber: String,
  },
  items: [
    {
      productId: mongoose.Schema.Types.ObjectId,
      name: String,
      hsnCode: String,
      costPrice: { type: Number, default: 0 },
      price: Number,
      quantity: Number,
      gstPercent: Number,
      total: Number,
    },
  ],
  subTotal: Number,
  discountPercent: { type: Number, default: 0 },
  discountAmount: { type: Number, default: 0 },
  gstTotal: { type: Number, default: 0 },
  grandTotal: Number,
  notes: { type: String, default: "" },
  paymentMethod: {
    type: String,
    enum: ["Cash", "UPI", "Card", "Credit"],
    default: "Cash",
  },
  amountPaid: { type: Number, default: 0 },
  balanceDue: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ["Paid", "Pending", "Overdue", "Returned"],
    default: "Pending",
  },
  createdAt: { type: Date, default: Date.now },
});

invoiceSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Invoice", invoiceSchema);
