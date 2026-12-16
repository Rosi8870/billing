import { useEffect, useState } from "react";
import api from "../api/axios";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  TrendingUp,
  IndianRupee,
  Receipt,
  AlertCircle,
  Percent,
  Download,
  Award,
  Users,
  Layers,
} from "lucide-react";

const PIE_COLORS = ["#f59e0b", "#10b981", "#38bdf8", "#a855f7"];

const StatCard = ({ title, value, sub, icon, accent }) => {
  const IconComp = icon;
  return (
    <div className="pro-card p-5 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 truncate">
          {title}
        </p>
        <h3 className="mt-2 text-2xl font-extrabold text-white font-mono-num truncate">
          {value}
        </h3>
        {sub && <p className="mt-1 text-xs text-zinc-400 truncate">{sub}</p>}
      </div>
      <div className={`p-2.5 rounded-xl border shrink-0 ${accent}`}>
        <IconComp size={18} />
      </div>
    </div>
  );
};

export default function Reports() {
  const [daily, setDaily] = useState([]);
  const [paymentSummary, setPaymentSummary] = useState([]);
  const [overview, setOverview] = useState({
    kpis: {
      revenue: 0,
      cost: 0,
      profit: 0,
      marginPercent: 0,
      gstCollected: 0,
      discountTotal: 0,
      pendingDue: 0,
      returnedCount: 0,
      invoiceCount: 0,
      avgInvoice: 0,
    },
    categorySales: [],
    topCustomers: [],
    topProductsDetailed: [],
  });
  const [range, setRange] = useState("30d");

  useEffect(() => {
    const daysMap = { "7d": 7, "30d": 30, "90d": 90, all: 0 };
    const days = daysMap[range] ?? 30;
    const qs = days > 0 ? `?days=${days}` : "";

    Promise.all([
      api.get(`/reports/daily${qs}`),
      api.get(`/reports/payment-summary${qs}`),
      api.get(`/reports/overview${qs}`),
    ])
      .then(([d, ps, ov]) => {
        setDaily(d.data || []);
        setPaymentSummary(ps.data || []);
        if (ov.data) setOverview(ov.data);
      })
      .catch(() => {});
  }, [range]);

  const { kpis, categorySales, topCustomers, topProductsDetailed } = overview;

  const totalCategoryRevenue = categorySales.reduce((s, c) => s + (c.total || 0), 0);
  const totalPaymentRevenue = paymentSummary.reduce((s, p) => s + (p.total || 0), 0);

  const exportReportCSV = () => {
    const lines = [
      ["Metric", "Value"].join(","),
      ["Range", range].join(","),
      ["Revenue", kpis.revenue].join(","),
      ["Est. Profit", kpis.profit].join(","),
      ["Margin %", kpis.marginPercent].join(","),
      ["GST Collected", kpis.gstCollected].join(","),
      ["Discounts Given", kpis.discountTotal].join(","),
      ["Pending Due", kpis.pendingDue].join(","),
      ["Invoices", kpis.invoiceCount].join(","),
      "",
      ["Top Product", "Qty", "Revenue", "Est. Profit"].join(","),
      ...topProductsDetailed.map((p) =>
        [`"${String(p.name).replace(/"/g, '""')}"`, p.qty, p.revenue, p.profit].join(",")
      ),
    ].join("\n");

    const blob = new Blob([lines], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `analytics-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportGstrCSV = async () => {
    try {
      const res = await api.get("/invoices");
      const allInvoices = Array.isArray(res.data) ? res.data : res.data?.items || [];
      const daysMap = { "7d": 7, "30d": 30, "90d": 90, all: 0 };
      const days = daysMap[range] ?? 30;
      const since = days > 0 ? new Date(Date.now() - days * 86400000) : null;

      const rateMap = new Map();
      for (const inv of allInvoices) {
        if (inv.status === "Returned") continue;
        if (since && new Date(inv.createdAt) < since) continue;
        for (const item of inv.items || []) {
          const rate = Number(item.gstPercent) || 0;
          const taxable = (Number(item.price) || 0) * (Number(item.quantity) || 0);
          const tax = (taxable * rate) / 100;
          const prev = rateMap.get(rate) || { rate, taxable: 0, tax: 0, total: 0 };
          prev.taxable += taxable;
          prev.tax += tax;
          prev.total += taxable + tax;
          rateMap.set(rate, prev);
        }
      }

      const rows = Array.from(rateMap.values()).sort((a, b) => a.rate - b.rate);
      const csvLines = [
        ["GST Rate %", "Taxable Value", "CGST", "SGST", "Total GST", "Total Value"].join(","),
        ...rows.map((r) =>
          [
            r.rate,
            r.taxable.toFixed(2),
            (r.tax / 2).toFixed(2),
            (r.tax / 2).toFixed(2),
            r.tax.toFixed(2),
            r.total.toFixed(2),
          ].join(",")
        ),
      ].join("\n");

      const blob = new Blob([csvLines], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `gstr-summary-${range}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // ignore if offline/unavailable
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-zinc-400 text-sm">
          Profitability, category mix, customer spend &amp; register breakdown
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 p-1 bg-[#121216] rounded-xl border border-white/10">
            {[
              { id: "7d", label: "7D" },
              { id: "30d", label: "30D" },
              { id: "90d", label: "90D" },
              { id: "all", label: "All" },
            ].map((r) => (
              <button
                key={r.id}
                onClick={() => setRange(r.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                  range === r.id
                    ? "bg-amber-400 text-zinc-950"
                    : "text-zinc-400 hover:text-white hover:bg-white/5"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <button
            onClick={exportGstrCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#121216] border border-amber-400/25 hover:border-amber-400/50 text-amber-400 text-xs font-bold transition-colors"
          >
            <Download size={14} /> GSTR CSV
          </button>

          <button
            onClick={exportReportCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#121216] border border-white/10 hover:border-white/20 text-zinc-200 text-xs font-bold transition-colors"
          >
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* 5 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="Period Revenue"
          value={`₹${Math.round(kpis.revenue).toLocaleString()}`}
          sub={`${kpis.invoiceCount} active bills`}
          icon={IndianRupee}
          accent="bg-amber-400/10 border-amber-400/20 text-amber-400"
        />
        <StatCard
          title="Est. Profit"
          value={`₹${Math.round(kpis.profit).toLocaleString()}`}
          sub={`${kpis.marginPercent}% margin`}
          icon={TrendingUp}
          accent="bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
        />
        <StatCard
          title="Avg. Bill Value"
          value={`₹${Math.round(kpis.avgInvoice).toLocaleString()}`}
          sub={`${kpis.returnedCount} returned`}
          icon={Receipt}
          accent="bg-sky-500/10 border-sky-500/20 text-sky-400"
        />
        <StatCard
          title="GST & Discounts"
          value={`₹${Math.round(kpis.gstCollected).toLocaleString()}`}
          sub={`Disc: ₹${Math.round(kpis.discountTotal).toLocaleString()}`}
          icon={Percent}
          accent="bg-purple-500/10 border-purple-500/20 text-purple-400"
        />
        <StatCard
          title="Receivables / Due"
          value={`₹${Math.round(kpis.pendingDue).toLocaleString()}`}
          sub="Pending & overdue"
          icon={AlertCircle}
          accent={
            kpis.pendingDue > 0
              ? "bg-red-500/10 border-red-500/20 text-red-400"
              : "bg-white/5 border-white/10 text-zinc-400"
          }
        />
      </div>

      {/* Row 2: Daily Revenue Trend + Payment Mode Donut */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 pro-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">Revenue Trajectory</h3>
              <p className="text-xs text-zinc-500">Daily billing volume over selected period</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={daily} margin={{ top: 5, right: 10, left: 5, bottom: 0 }}>
                <defs>
                  <linearGradient id="analyticsGold" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff0a" vertical={false} />
                <XAxis
                  dataKey="_id"
                  stroke="#52525b"
                  tick={{ fill: "#71717a", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  width={65}
                  stroke="#52525b"
                  tick={{ fill: "#71717a", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `₹${v}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#18181b",
                    borderColor: "#ffffff1a",
                    borderRadius: "12px",
                    color: "#fafafa",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#f59e0b"
                  strokeWidth={2.5}
                  fill="url(#analyticsGold)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Payment Mode Donut */}
        <div className="pro-card p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Payment Mix</h3>
            <p className="text-xs text-zinc-500">Register closing by tender type</p>
          </div>

          {paymentSummary.length > 0 ? (
            <>
              <div className="h-44 my-2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={paymentSummary}
                      dataKey="total"
                      nameKey="_id"
                      innerRadius={45}
                      outerRadius={70}
                      paddingAngle={3}
                    >
                      {paymentSummary.map((entry, idx) => (
                        <Cell
                          key={entry._id}
                          fill={PIE_COLORS[idx % PIE_COLORS.length]}
                          stroke="transparent"
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#18181b",
                        borderColor: "#ffffff1a",
                        borderRadius: "12px",
                        color: "#fafafa",
                        fontSize: "12px",
                      }}
                      formatter={(val) => `₹${Number(val).toLocaleString()}`}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5">
                {paymentSummary.map((pm, idx) => {
                  const pct =
                    totalPaymentRevenue > 0
                      ? Math.round((pm.total / totalPaymentRevenue) * 100)
                      : 0;
                  return (
                    <div
                      key={pm._id}
                      className="flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                        />
                        <span className="font-semibold text-zinc-200">{pm._id}</span>
                        <span className="text-zinc-500">({pm.count})</span>
                      </div>
                      <span className="font-mono-num font-bold text-white">
                        ₹{Math.round(pm.total).toLocaleString()}{" "}
                        <span className="text-zinc-500 font-normal">({pct}%)</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="py-16 text-center text-xs text-zinc-500">
              No payment data in this period.
            </div>
          )}
        </div>
      </div>

      {/* Row 3: Category Mix + Top Products Table + Top Customers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Category Breakdown */}
        <div className="pro-card p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Layers size={16} className="text-amber-400" />
            <h3 className="text-sm font-bold text-white">Sales by Category</h3>
          </div>
          {categorySales.length > 0 ? (
            <div className="space-y-3">
              {categorySales.map((cat) => {
                const pct =
                  totalCategoryRevenue > 0
                    ? Math.round((cat.total / totalCategoryRevenue) * 100)
                    : 0;
                return (
                  <div key={cat.name} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-zinc-200">
                        {cat.name}{" "}
                        <span className="text-zinc-500 font-normal">({cat.qty} sold)</span>
                      </span>
                      <span className="font-mono-num font-bold text-amber-400">
                        ₹{Math.round(cat.total).toLocaleString()} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-amber-400"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-zinc-500 py-8 text-center">No category sales yet.</p>
          )}
        </div>

        {/* Top Products Leaderboard */}
        <div className="pro-card p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Award size={16} className="text-emerald-400" />
            <h3 className="text-sm font-bold text-white">Top Products (Revenue &amp; Profit)</h3>
          </div>
          {topProductsDetailed.length > 0 ? (
            <div className="space-y-2">
              {topProductsDetailed.map((p, idx) => (
                <div
                  key={p.name}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-[#09090b] border border-white/[0.06] text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="h-5 w-5 rounded-md bg-white/5 text-zinc-400 font-mono-num font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-white truncate">{p.name}</p>
                      <p className="text-[11px] text-zinc-500 font-mono-num">{p.qty} units</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-white font-mono-num">
                      ₹{Math.round(p.revenue).toLocaleString()}
                    </p>
                    <p className="text-[11px] text-emerald-400 font-mono-num">
                      +₹{Math.round(p.profit).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-zinc-500 py-8 text-center">No product sales yet.</p>
          )}
        </div>

        {/* Top Customers Leaderboard */}
        <div className="pro-card p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Users size={16} className="text-sky-400" />
            <h3 className="text-sm font-bold text-white">Top Customers</h3>
          </div>
          {topCustomers.length > 0 ? (
            <div className="space-y-2">
              {topCustomers.map((c, idx) => (
                <div
                  key={`${c.name}-${idx}`}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-[#09090b] border border-white/[0.06] text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-7 w-7 rounded-lg bg-amber-400/10 text-amber-400 font-bold flex items-center justify-center shrink-0">
                      {c.name[0].toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-white truncate">{c.name}</p>
                      <p className="text-[11px] text-zinc-500 font-mono-num">
                        {c.count} bills{c.phone ? ` · ${c.phone}` : ""}
                      </p>
                    </div>
                  </div>
                  <span className="font-bold text-amber-400 font-mono-num shrink-0">
                    ₹{Math.round(c.total).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-zinc-500 py-8 text-center">No customer sales yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
