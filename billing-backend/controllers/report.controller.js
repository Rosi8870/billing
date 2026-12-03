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
