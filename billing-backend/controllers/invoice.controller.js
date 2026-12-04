const Invoice = require("../models/Invoice");
const Product = require("../models/Product");
const Customer = require("../models/Customer");
const Settings = require("../models/Settings");
const Counter = require("../models/Counter");
const generateInvoicePDF = require("../utils/generateInvoicePDF");

let droppedUniqueIndex = false;
async function ensureNonUniqueInvoiceIndex() {
  if (droppedUniqueIndex) return;
  droppedUniqueIndex = true;
  await Invoice.collection.dropIndex("invoiceNumber_1").catch(() => {});
}

function getLocalDateKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// CREATE INVOICE
exports.createInvoice = async (req, res) => {
  const decremented = [];
  try {
    const { customerId, items, status, discountPercent = 0, paymentMethod = "Cash", amountPaid, notes = "" } = req.body;
    const validStatus = ["Paid", "Pending", "Overdue"].includes(status) ? status : "Pending";
    const validPayment = ["Cash", "UPI", "Card", "Credit"].includes(paymentMethod) ? paymentMethod : "Cash";

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ msg: "At least one item is required" });
    }

    let customerData = {
      name: "Walk-in Customer",
      phone: "",
      gstNumber: "",
    };

    if (customerId && customerId !== "walk-in") {
      const customer = await Customer.findById(customerId);
      if (!customer) {
        return res.status(400).json({ msg: "Customer not found" });
      }
      customerData = {
        _id: customer._id,
        name: customer.name,
        phone: customer.phone,
        gstNumber: customer.gstNumber,
      };
    }

    // Aggregate requested quantities per productId and validate all items first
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
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(400).json({ msg: "Product not found" });
      }
      if (product.stock < totalQty) {
        return res
          .status(400)
          .json({ msg: `Insufficient stock for ${product.name}` });
      }
      productsMap.set(productId, product);
    }

    // Atomically decrement stock for each product, rolling back if any fails
    for (const [productId, totalQty] of qtyByProduct.entries()) {
      const updated = await Product.findOneAndUpdate(
        { _id: productId, stock: { $gte: totalQty } },
        { $inc: { stock: -totalQty } },
        { new: true }
      );
      if (!updated) {
        // Rollback previously decremented products
        for (const prev of decremented) {
          await Product.findByIdAndUpdate(prev.productId, { $inc: { stock: prev.qty } });
        }
        const prod = productsMap.get(productId);
        return res.status(400).json({ msg: `Insufficient stock for ${prod.name}` });
      }
      decremented.push({ productId, qty: totalQty });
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

    await ensureNonUniqueInvoiceIndex();
    const settings = await Settings.findOne();
    const prefix = settings?.invoicePrefix ? String(settings.invoicePrefix).trim() : "INV-";
    const counter = await Counter.findByIdAndUpdate(
      getLocalDateKey(),
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
    );

    const invoice = new Invoice({
      invoiceNumber: `${prefix}${counter.seq}`,
      customer: customerData,
      items: finalItems,
      subTotal,
      discountPercent: discPct,
      discountAmount,
      gstTotal,
      grandTotal,
      notes: String(notes || "").trim(),
      paymentMethod: validPayment,
      amountPaid: paid,
      balanceDue,
      status: balanceDue === 0 && validStatus === "Pending" ? "Paid" : validStatus,
    });

    await invoice.save();
    res.status(201).json(invoice);
  } catch (err) {
    // Rollback stock if invoice save failed after stock decrement
    for (const prev of decremented) {
      await Product.findByIdAndUpdate(prev.productId, { $inc: { stock: prev.qty } }).catch(() => {});
    }
    res.status(500).json({ error: err.message });
  }
};

// GET ALL INVOICES (supports optional ?page=&limit=&search=&status=)
exports.getInvoices = async (req, res) => {
  try {
    if (req.query.page) {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
      const filter = {};
      if (req.query.status && req.query.status !== "All") {
        filter.status = req.query.status;
      }
      if (req.query.search && req.query.search.trim()) {
        const regex = new RegExp(req.query.search.trim(), "i");
        filter.$or = [{ invoiceNumber: regex }, { "customer.name": regex }];
      }
      const [items, total] = await Promise.all([
        Invoice.find(filter)
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit),
        Invoice.countDocuments(filter),
      ]);
      return res.json({
        items,
        total,
        page,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      });
    }
    const invoices = await Invoice.find().sort({ createdAt: -1 });
    res.json(invoices);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET SINGLE INVOICE
exports.getInvoiceById = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      return res.status(404).json({ msg: "Invoice not found" });
    }
    res.json(invoice);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DOWNLOAD PDF
exports.downloadInvoicePDF = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      return res.status(404).json({ msg: "Invoice not found" });
    }

    await generateInvoicePDF(invoice, res);
  } catch (err) {
    if (!res.headersSent) {
      res.status(500).json({ error: err.message });
    }
  }
};

// UPDATE STATUS
exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["Paid", "Pending", "Overdue", "Returned"].includes(status)) {
      return res.status(400).json({ msg: "Invalid status value" });
    }
    const updated = await Invoice.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ msg: "Invoice not found" });
    }
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// RETURN INVOICE (RESTORE STOCK)
exports.returnInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      return res.status(404).json({ msg: "Invoice not found" });
    }
    if (invoice.status === "Returned") {
      return res.status(400).json({ msg: "Invoice is already marked as Returned" });
    }

    for (const item of invoice.items || []) {
      if (item.productId && item.quantity > 0) {
        await Product.findByIdAndUpdate(item.productId, {
          $inc: { stock: item.quantity },
        });
      }
    }

    invoice.status = "Returned";
    await invoice.save();
    res.json(invoice);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// RECORD PARTIAL / FULL PAYMENT
exports.recordPayment = async (req, res) => {
  try {
    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ msg: "Valid positive payment amount is required" });
    }
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      return res.status(404).json({ msg: "Invoice not found" });
    }
    if (invoice.status === "Returned") {
      return res.status(400).json({ msg: "Cannot record payment on a returned invoice" });
    }

    const currentPaid = invoice.amountPaid || 0;
    const nextPaid = Math.min(invoice.grandTotal, currentPaid + amount);
    const nextBalance = Math.max(0, invoice.grandTotal - nextPaid);

    invoice.amountPaid = nextPaid;
    invoice.balanceDue = nextBalance;
    if (req.body.paymentMethod && ["Cash", "UPI", "Card", "Credit"].includes(req.body.paymentMethod)) {
      invoice.paymentMethod = req.body.paymentMethod;
    }
    if (nextBalance <= 0.01) {
      invoice.balanceDue = 0;
      invoice.status = "Paid";
    }

    await invoice.save();
    res.json(invoice);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE INVOICE
exports.deleteInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      return res.status(404).json({ msg: "Invoice not found" });
    }

    // Restore product stock
    for (const item of invoice.items || []) {
      if (item.productId && item.quantity > 0) {
        await Product.findByIdAndUpdate(item.productId, {
          $inc: { stock: item.quantity },
        });
      }
    }

    await Invoice.findByIdAndDelete(req.params.id);
    res.json({ message: "Invoice deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
