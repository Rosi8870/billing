const Invoice = require("../models/Invoice");
const Product = require("../models/Product");
const Customer = require("../models/Customer");
const generateInvoicePDF = require("../utils/generateInvoicePDF");

// CREATE INVOICE
exports.createInvoice = async (req, res) => {
  const decremented = [];
  try {
    const { customerId, items, status } = req.body;
    const validStatus = ["Paid", "Pending", "Overdue"].includes(status) ? status : "Pending";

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
        price: product.price,
        quantity: qty,
        gstPercent: product.gstPercent || 0,
        total,
      };
    });

    const invoice = new Invoice({
      invoiceNumber: "INV-" + Date.now(),
      customer: customerData,
      items: finalItems,
      subTotal,
      gstTotal,
      grandTotal: subTotal + gstTotal,
      status: validStatus,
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

// GET ALL INVOICES
exports.getInvoices = async (req, res) => {
  try {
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
    if (!["Paid", "Pending", "Overdue"].includes(status)) {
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
