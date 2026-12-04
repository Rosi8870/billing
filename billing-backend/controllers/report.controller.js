const Invoice = require("../models/Invoice");

const buildDateMatch = (daysParam) => {
  const days = Number(daysParam);
  if (!Number.isFinite(days) || days <= 0) return null;
  const since = new Date();
  since.setDate(since.getDate() - days);
  return { createdAt: { $gte: since } };
};

// DAILY SALES
exports.dailySales = async (req, res) => {
  try {
    const match = buildDateMatch(req.query.days);
    const pipeline = [
      ...(match ? [{ $match: match }] : []),
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
          total: { $sum: "$grandTotal" },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ];
    const data = await Invoice.aggregate(pipeline);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PROFIT & MARGIN SUMMARY
exports.profitSummary = async (req, res) => {
  try {
    const match = buildDateMatch(req.query.days);
    const invoices = await Invoice.find({ ...(match || {}), status: { $ne: "Returned" } });

    let revenue = 0;
    let cost = 0;
    for (const inv of invoices) {
      revenue += inv.grandTotal || 0;
      for (const item of inv.items || []) {
        cost += (item.costPrice || 0) * (item.quantity || 0);
      }
    }
    const profit = revenue - cost;
    const marginPercent = revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : 0;

    res.json({ revenue, cost, profit, marginPercent });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// COMPREHENSIVE ANALYTICS OVERVIEW
exports.overview = async (req, res) => {
  try {
    const match = buildDateMatch(req.query.days);
    const invoices = await Invoice.find(match || {});
    const Product = require("../models/Product");
    const products = await Product.find({}, "category");
    const categoryByProdId = new Map(
      products.map((p) => [String(p._id), p.category || "General"])
    );

    let revenue = 0;
    let cost = 0;
    let gstCollected = 0;
    let discountTotal = 0;
    let pendingDue = 0;
    let activeCount = 0;
    let returnedCount = 0;

    const categoryMap = new Map();
    const customerMap = new Map();
    const productMap = new Map();

    for (const inv of invoices) {
      if (inv.status === "Returned") {
        returnedCount += 1;
        continue;
      }
      activeCount += 1;
      revenue += inv.grandTotal || 0;
      gstCollected += inv.gstTotal || 0;
      discountTotal += inv.discountAmount || 0;
      if (inv.status === "Pending" || inv.status === "Overdue") {
        pendingDue += inv.balanceDue ?? Math.max(0, (inv.grandTotal || 0) - (inv.amountPaid || 0));
      }

      const custName = inv.customer?.name || "Walk-in Customer";
      const custKey = inv.customer?._id ? String(inv.customer._id) : custName;
      const existingCust = customerMap.get(custKey) || {
        name: custName,
        phone: inv.customer?.phone || "",
        total: 0,
        count: 0,
      };
      existingCust.total += inv.grandTotal || 0;
      existingCust.count += 1;
      customerMap.set(custKey, existingCust);

      for (const item of inv.items || []) {
        const itemCost = (item.costPrice || 0) * (item.quantity || 0);
        cost += itemCost;

        const cat = categoryByProdId.get(String(item.productId)) || "General";
        const prevCat = categoryMap.get(cat) || { name: cat, total: 0, qty: 0 };
        prevCat.total += item.total || 0;
        prevCat.qty += item.quantity || 0;
        categoryMap.set(cat, prevCat);

        const pName = item.name || "Unknown";
        const prevProd = productMap.get(pName) || { name: pName, qty: 0, revenue: 0, profit: 0 };
        prevProd.qty += item.quantity || 0;
        prevProd.revenue += item.total || 0;
        prevProd.profit += (item.total || 0) - itemCost;
        productMap.set(pName, prevProd);
      }
    }

    const profit = revenue - cost;
    const marginPercent = revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : 0;
    const avgInvoice = activeCount > 0 ? Math.round(revenue / activeCount) : 0;

    const categorySales = Array.from(categoryMap.values()).sort((a, b) => b.total - a.total);
    const topCustomers = Array.from(customerMap.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
    const topProductsDetailed = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    res.json({
      kpis: {
        revenue,
        cost,
        profit,
        marginPercent,
        gstCollected,
        discountTotal,
        pendingDue,
        returnedCount,
        invoiceCount: activeCount,
        avgInvoice,
      },
      categorySales,
      topCustomers,
      topProductsDetailed,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PAYMENT METHOD SUMMARY (DAILY CLOSING / REGISTER)
exports.paymentSummary = async (req, res) => {
  try {
    const match = buildDateMatch(req.query.days);
    const pipeline = [
      { $match: { ...(match || {}), status: { $ne: "Returned" } } },
      {
        $group: {
          _id: { $ifNull: ["$paymentMethod", "Cash"] },
          total: { $sum: "$grandTotal" },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ];
    const data = await Invoice.aggregate(pipeline);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PROFIT & MARGIN SUMMARY
exports.profitSummary = async (req, res) => {
  try {
    const match = buildDateMatch(req.query.days);
    const invoices = await Invoice.find({ ...(match || {}), status: { $ne: "Returned" } });

    let revenue = 0;
    let cost = 0;
    for (const inv of invoices) {
      revenue += inv.grandTotal || 0;
      for (const item of inv.items || []) {
        cost += (item.costPrice || 0) * (item.quantity || 0);
      }
    }
    const profit = revenue - cost;
    const marginPercent = revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : 0;

    res.json({ revenue, cost, profit, marginPercent });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// COMPREHENSIVE ANALYTICS OVERVIEW
exports.overview = async (req, res) => {
  try {
    const match = buildDateMatch(req.query.days);
    const invoices = await Invoice.find(match || {});
    const Product = require("../models/Product");
    const products = await Product.find({}, "category");
    const categoryByProdId = new Map(
      products.map((p) => [String(p._id), p.category || "General"])
    );

    let revenue = 0;
    let cost = 0;
    let gstCollected = 0;
    let discountTotal = 0;
    let pendingDue = 0;
    let activeCount = 0;
    let returnedCount = 0;

    const categoryMap = new Map();
    const customerMap = new Map();
    const productMap = new Map();

    for (const inv of invoices) {
      if (inv.status === "Returned") {
        returnedCount += 1;
        continue;
      }
      activeCount += 1;
      revenue += inv.grandTotal || 0;
      gstCollected += inv.gstTotal || 0;
      discountTotal += inv.discountAmount || 0;
      if (inv.status === "Pending" || inv.status === "Overdue") {
        pendingDue += inv.balanceDue ?? Math.max(0, (inv.grandTotal || 0) - (inv.amountPaid || 0));
      }

      const custName = inv.customer?.name || "Walk-in Customer";
      const custKey = inv.customer?._id ? String(inv.customer._id) : custName;
      const existingCust = customerMap.get(custKey) || {
        name: custName,
        phone: inv.customer?.phone || "",
        total: 0,
        count: 0,
      };
      existingCust.total += inv.grandTotal || 0;
      existingCust.count += 1;
      customerMap.set(custKey, existingCust);

      for (const item of inv.items || []) {
        const itemCost = (item.costPrice || 0) * (item.quantity || 0);
        cost += itemCost;

        const cat = categoryByProdId.get(String(item.productId)) || "General";
        const prevCat = categoryMap.get(cat) || { name: cat, total: 0, qty: 0 };
        prevCat.total += item.total || 0;
        prevCat.qty += item.quantity || 0;
        categoryMap.set(cat, prevCat);

        const pName = item.name || "Unknown";
        const prevProd = productMap.get(pName) || { name: pName, qty: 0, revenue: 0, profit: 0 };
        prevProd.qty += item.quantity || 0;
        prevProd.revenue += item.total || 0;
        prevProd.profit += (item.total || 0) - itemCost;
        productMap.set(pName, prevProd);
      }
    }

    const profit = revenue - cost;
    const marginPercent = revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : 0;
    const avgInvoice = activeCount > 0 ? Math.round(revenue / activeCount) : 0;

    const categorySales = Array.from(categoryMap.values()).sort((a, b) => b.total - a.total);
    const topCustomers = Array.from(customerMap.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
    const topProductsDetailed = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    res.json({
      kpis: {
        revenue,
        cost,
        profit,
        marginPercent,
        gstCollected,
        discountTotal,
        pendingDue,
        returnedCount,
        invoiceCount: activeCount,
        avgInvoice,
      },
      categorySales,
      topCustomers,
      topProductsDetailed,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// MONTHLY SALES
exports.monthlySales = async (req, res) => {
  try {
    const match = buildDateMatch(req.query.days);
    const pipeline = [
      ...(match ? [{ $match: match }] : []),
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m", date: "$createdAt" },
          },
          total: { $sum: "$grandTotal" },
        },
      },
      { $sort: { _id: 1 } },
    ];
    const data = await Invoice.aggregate(pipeline);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PROFIT & MARGIN SUMMARY
exports.profitSummary = async (req, res) => {
  try {
    const match = buildDateMatch(req.query.days);
    const invoices = await Invoice.find({ ...(match || {}), status: { $ne: "Returned" } });

    let revenue = 0;
    let cost = 0;
    for (const inv of invoices) {
      revenue += inv.grandTotal || 0;
      for (const item of inv.items || []) {
        cost += (item.costPrice || 0) * (item.quantity || 0);
      }
    }
    const profit = revenue - cost;
    const marginPercent = revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : 0;

    res.json({ revenue, cost, profit, marginPercent });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// COMPREHENSIVE ANALYTICS OVERVIEW
exports.overview = async (req, res) => {
  try {
    const match = buildDateMatch(req.query.days);
    const invoices = await Invoice.find(match || {});
    const Product = require("../models/Product");
    const products = await Product.find({}, "category");
    const categoryByProdId = new Map(
      products.map((p) => [String(p._id), p.category || "General"])
    );

    let revenue = 0;
    let cost = 0;
    let gstCollected = 0;
    let discountTotal = 0;
    let pendingDue = 0;
    let activeCount = 0;
    let returnedCount = 0;

    const categoryMap = new Map();
    const customerMap = new Map();
    const productMap = new Map();

    for (const inv of invoices) {
      if (inv.status === "Returned") {
        returnedCount += 1;
        continue;
      }
      activeCount += 1;
      revenue += inv.grandTotal || 0;
      gstCollected += inv.gstTotal || 0;
      discountTotal += inv.discountAmount || 0;
      if (inv.status === "Pending" || inv.status === "Overdue") {
        pendingDue += inv.balanceDue ?? Math.max(0, (inv.grandTotal || 0) - (inv.amountPaid || 0));
      }

      const custName = inv.customer?.name || "Walk-in Customer";
      const custKey = inv.customer?._id ? String(inv.customer._id) : custName;
      const existingCust = customerMap.get(custKey) || {
        name: custName,
        phone: inv.customer?.phone || "",
        total: 0,
        count: 0,
      };
      existingCust.total += inv.grandTotal || 0;
      existingCust.count += 1;
      customerMap.set(custKey, existingCust);

      for (const item of inv.items || []) {
        const itemCost = (item.costPrice || 0) * (item.quantity || 0);
        cost += itemCost;

        const cat = categoryByProdId.get(String(item.productId)) || "General";
        const prevCat = categoryMap.get(cat) || { name: cat, total: 0, qty: 0 };
        prevCat.total += item.total || 0;
        prevCat.qty += item.quantity || 0;
        categoryMap.set(cat, prevCat);

        const pName = item.name || "Unknown";
        const prevProd = productMap.get(pName) || { name: pName, qty: 0, revenue: 0, profit: 0 };
        prevProd.qty += item.quantity || 0;
        prevProd.revenue += item.total || 0;
        prevProd.profit += (item.total || 0) - itemCost;
        productMap.set(pName, prevProd);
      }
    }

    const profit = revenue - cost;
    const marginPercent = revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : 0;
    const avgInvoice = activeCount > 0 ? Math.round(revenue / activeCount) : 0;

    const categorySales = Array.from(categoryMap.values()).sort((a, b) => b.total - a.total);
    const topCustomers = Array.from(customerMap.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
    const topProductsDetailed = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    res.json({
      kpis: {
        revenue,
        cost,
        profit,
        marginPercent,
        gstCollected,
        discountTotal,
        pendingDue,
        returnedCount,
        invoiceCount: activeCount,
        avgInvoice,
      },
      categorySales,
      topCustomers,
      topProductsDetailed,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PAYMENT METHOD SUMMARY (DAILY CLOSING / REGISTER)
exports.paymentSummary = async (req, res) => {
  try {
    const match = buildDateMatch(req.query.days);
    const pipeline = [
      { $match: { ...(match || {}), status: { $ne: "Returned" } } },
      {
        $group: {
          _id: { $ifNull: ["$paymentMethod", "Cash"] },
          total: { $sum: "$grandTotal" },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ];
    const data = await Invoice.aggregate(pipeline);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PROFIT & MARGIN SUMMARY
exports.profitSummary = async (req, res) => {
  try {
    const match = buildDateMatch(req.query.days);
    const invoices = await Invoice.find({ ...(match || {}), status: { $ne: "Returned" } });

    let revenue = 0;
    let cost = 0;
    for (const inv of invoices) {
      revenue += inv.grandTotal || 0;
      for (const item of inv.items || []) {
        cost += (item.costPrice || 0) * (item.quantity || 0);
      }
    }
    const profit = revenue - cost;
    const marginPercent = revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : 0;

    res.json({ revenue, cost, profit, marginPercent });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// COMPREHENSIVE ANALYTICS OVERVIEW
exports.overview = async (req, res) => {
  try {
    const match = buildDateMatch(req.query.days);
    const invoices = await Invoice.find(match || {});
    const Product = require("../models/Product");
    const products = await Product.find({}, "category");
    const categoryByProdId = new Map(
      products.map((p) => [String(p._id), p.category || "General"])
    );

    let revenue = 0;
    let cost = 0;
    let gstCollected = 0;
    let discountTotal = 0;
    let pendingDue = 0;
    let activeCount = 0;
    let returnedCount = 0;

    const categoryMap = new Map();
    const customerMap = new Map();
    const productMap = new Map();

    for (const inv of invoices) {
      if (inv.status === "Returned") {
        returnedCount += 1;
        continue;
      }
      activeCount += 1;
      revenue += inv.grandTotal || 0;
      gstCollected += inv.gstTotal || 0;
      discountTotal += inv.discountAmount || 0;
      if (inv.status === "Pending" || inv.status === "Overdue") {
        pendingDue += inv.balanceDue ?? Math.max(0, (inv.grandTotal || 0) - (inv.amountPaid || 0));
      }

      const custName = inv.customer?.name || "Walk-in Customer";
      const custKey = inv.customer?._id ? String(inv.customer._id) : custName;
      const existingCust = customerMap.get(custKey) || {
        name: custName,
        phone: inv.customer?.phone || "",
        total: 0,
        count: 0,
      };
      existingCust.total += inv.grandTotal || 0;
      existingCust.count += 1;
      customerMap.set(custKey, existingCust);

      for (const item of inv.items || []) {
        const itemCost = (item.costPrice || 0) * (item.quantity || 0);
        cost += itemCost;

        const cat = categoryByProdId.get(String(item.productId)) || "General";
        const prevCat = categoryMap.get(cat) || { name: cat, total: 0, qty: 0 };
        prevCat.total += item.total || 0;
        prevCat.qty += item.quantity || 0;
        categoryMap.set(cat, prevCat);

        const pName = item.name || "Unknown";
        const prevProd = productMap.get(pName) || { name: pName, qty: 0, revenue: 0, profit: 0 };
        prevProd.qty += item.quantity || 0;
        prevProd.revenue += item.total || 0;
        prevProd.profit += (item.total || 0) - itemCost;
        productMap.set(pName, prevProd);
      }
    }

    const profit = revenue - cost;
    const marginPercent = revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : 0;
    const avgInvoice = activeCount > 0 ? Math.round(revenue / activeCount) : 0;

    const categorySales = Array.from(categoryMap.values()).sort((a, b) => b.total - a.total);
    const topCustomers = Array.from(customerMap.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
    const topProductsDetailed = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    res.json({
      kpis: {
        revenue,
        cost,
        profit,
        marginPercent,
        gstCollected,
        discountTotal,
        pendingDue,
        returnedCount,
        invoiceCount: activeCount,
        avgInvoice,
      },
      categorySales,
      topCustomers,
      topProductsDetailed,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// TOP PRODUCTS
exports.topProducts = async (req, res) => {
  try {
    const match = buildDateMatch(req.query.days);
    const pipeline = [
      ...(match ? [{ $match: match }] : []),
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.name",
          qty: { $sum: "$items.quantity" },
          revenue: { $sum: "$items.total" },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 5 },
    ];
    const data = await Invoice.aggregate(pipeline);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PROFIT & MARGIN SUMMARY
exports.profitSummary = async (req, res) => {
  try {
    const match = buildDateMatch(req.query.days);
    const invoices = await Invoice.find({ ...(match || {}), status: { $ne: "Returned" } });

    let revenue = 0;
    let cost = 0;
    for (const inv of invoices) {
      revenue += inv.grandTotal || 0;
      for (const item of inv.items || []) {
        cost += (item.costPrice || 0) * (item.quantity || 0);
      }
    }
    const profit = revenue - cost;
    const marginPercent = revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : 0;

    res.json({ revenue, cost, profit, marginPercent });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// COMPREHENSIVE ANALYTICS OVERVIEW
exports.overview = async (req, res) => {
  try {
    const match = buildDateMatch(req.query.days);
    const invoices = await Invoice.find(match || {});
    const Product = require("../models/Product");
    const products = await Product.find({}, "category");
    const categoryByProdId = new Map(
      products.map((p) => [String(p._id), p.category || "General"])
    );

    let revenue = 0;
    let cost = 0;
    let gstCollected = 0;
    let discountTotal = 0;
    let pendingDue = 0;
    let activeCount = 0;
    let returnedCount = 0;

    const categoryMap = new Map();
    const customerMap = new Map();
    const productMap = new Map();

    for (const inv of invoices) {
      if (inv.status === "Returned") {
        returnedCount += 1;
        continue;
      }
      activeCount += 1;
      revenue += inv.grandTotal || 0;
      gstCollected += inv.gstTotal || 0;
      discountTotal += inv.discountAmount || 0;
      if (inv.status === "Pending" || inv.status === "Overdue") {
        pendingDue += inv.balanceDue ?? Math.max(0, (inv.grandTotal || 0) - (inv.amountPaid || 0));
      }

      const custName = inv.customer?.name || "Walk-in Customer";
      const custKey = inv.customer?._id ? String(inv.customer._id) : custName;
      const existingCust = customerMap.get(custKey) || {
        name: custName,
        phone: inv.customer?.phone || "",
        total: 0,
        count: 0,
      };
      existingCust.total += inv.grandTotal || 0;
      existingCust.count += 1;
      customerMap.set(custKey, existingCust);

      for (const item of inv.items || []) {
        const itemCost = (item.costPrice || 0) * (item.quantity || 0);
        cost += itemCost;

        const cat = categoryByProdId.get(String(item.productId)) || "General";
        const prevCat = categoryMap.get(cat) || { name: cat, total: 0, qty: 0 };
        prevCat.total += item.total || 0;
        prevCat.qty += item.quantity || 0;
        categoryMap.set(cat, prevCat);

        const pName = item.name || "Unknown";
        const prevProd = productMap.get(pName) || { name: pName, qty: 0, revenue: 0, profit: 0 };
        prevProd.qty += item.quantity || 0;
        prevProd.revenue += item.total || 0;
        prevProd.profit += (item.total || 0) - itemCost;
        productMap.set(pName, prevProd);
      }
    }

    const profit = revenue - cost;
    const marginPercent = revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : 0;
    const avgInvoice = activeCount > 0 ? Math.round(revenue / activeCount) : 0;

    const categorySales = Array.from(categoryMap.values()).sort((a, b) => b.total - a.total);
    const topCustomers = Array.from(customerMap.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
    const topProductsDetailed = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    res.json({
      kpis: {
        revenue,
        cost,
        profit,
        marginPercent,
        gstCollected,
        discountTotal,
        pendingDue,
        returnedCount,
        invoiceCount: activeCount,
        avgInvoice,
      },
      categorySales,
      topCustomers,
      topProductsDetailed,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PAYMENT METHOD SUMMARY (DAILY CLOSING / REGISTER)
exports.paymentSummary = async (req, res) => {
  try {
    const match = buildDateMatch(req.query.days);
    const pipeline = [
      { $match: { ...(match || {}), status: { $ne: "Returned" } } },
      {
        $group: {
          _id: { $ifNull: ["$paymentMethod", "Cash"] },
          total: { $sum: "$grandTotal" },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ];
    const data = await Invoice.aggregate(pipeline);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PROFIT & MARGIN SUMMARY
exports.profitSummary = async (req, res) => {
  try {
    const match = buildDateMatch(req.query.days);
    const invoices = await Invoice.find({ ...(match || {}), status: { $ne: "Returned" } });

    let revenue = 0;
    let cost = 0;
    for (const inv of invoices) {
      revenue += inv.grandTotal || 0;
      for (const item of inv.items || []) {
        cost += (item.costPrice || 0) * (item.quantity || 0);
      }
    }
    const profit = revenue - cost;
    const marginPercent = revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : 0;

    res.json({ revenue, cost, profit, marginPercent });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// COMPREHENSIVE ANALYTICS OVERVIEW
exports.overview = async (req, res) => {
  try {
    const match = buildDateMatch(req.query.days);
    const invoices = await Invoice.find(match || {});
    const Product = require("../models/Product");
    const products = await Product.find({}, "category");
    const categoryByProdId = new Map(
      products.map((p) => [String(p._id), p.category || "General"])
    );

    let revenue = 0;
    let cost = 0;
    let gstCollected = 0;
    let discountTotal = 0;
    let pendingDue = 0;
    let activeCount = 0;
    let returnedCount = 0;

    const categoryMap = new Map();
    const customerMap = new Map();
    const productMap = new Map();

    for (const inv of invoices) {
      if (inv.status === "Returned") {
        returnedCount += 1;
        continue;
      }
      activeCount += 1;
      revenue += inv.grandTotal || 0;
      gstCollected += inv.gstTotal || 0;
      discountTotal += inv.discountAmount || 0;
      if (inv.status === "Pending" || inv.status === "Overdue") {
        pendingDue += inv.balanceDue ?? Math.max(0, (inv.grandTotal || 0) - (inv.amountPaid || 0));
      }

      const custName = inv.customer?.name || "Walk-in Customer";
      const custKey = inv.customer?._id ? String(inv.customer._id) : custName;
      const existingCust = customerMap.get(custKey) || {
        name: custName,
        phone: inv.customer?.phone || "",
        total: 0,
        count: 0,
      };
      existingCust.total += inv.grandTotal || 0;
      existingCust.count += 1;
      customerMap.set(custKey, existingCust);

      for (const item of inv.items || []) {
        const itemCost = (item.costPrice || 0) * (item.quantity || 0);
        cost += itemCost;

        const cat = categoryByProdId.get(String(item.productId)) || "General";
        const prevCat = categoryMap.get(cat) || { name: cat, total: 0, qty: 0 };
        prevCat.total += item.total || 0;
        prevCat.qty += item.quantity || 0;
        categoryMap.set(cat, prevCat);

        const pName = item.name || "Unknown";
        const prevProd = productMap.get(pName) || { name: pName, qty: 0, revenue: 0, profit: 0 };
        prevProd.qty += item.quantity || 0;
        prevProd.revenue += item.total || 0;
        prevProd.profit += (item.total || 0) - itemCost;
        productMap.set(pName, prevProd);
      }
    }

    const profit = revenue - cost;
    const marginPercent = revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : 0;
    const avgInvoice = activeCount > 0 ? Math.round(revenue / activeCount) : 0;

    const categorySales = Array.from(categoryMap.values()).sort((a, b) => b.total - a.total);
    const topCustomers = Array.from(customerMap.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
    const topProductsDetailed = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    res.json({
      kpis: {
        revenue,
        cost,
        profit,
        marginPercent,
        gstCollected,
        discountTotal,
        pendingDue,
        returnedCount,
        invoiceCount: activeCount,
        avgInvoice,
      },
      categorySales,
      topCustomers,
      topProductsDetailed,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
