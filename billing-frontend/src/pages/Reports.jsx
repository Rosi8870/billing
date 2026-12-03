import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import {
  ResponsiveContainer,
  LineChart, Line,
  BarChart, Bar,
  XAxis, YAxis, Tooltip, CartesianGrid
} from "recharts";

const KpiCard = ({ title, value, badge }) => (
  <div className="pro-card p-6">
    <div className="flex items-center justify-between">
      <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">{title}</p>
      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/5 text-zinc-400 border border-white/10">
        {badge}
      </span>
    </div>
    <h3 className="mt-3 text-3xl font-extrabold text-white font-mono-num">{value}</h3>
  </div>
);

export default function Reports() {
  const [daily, setDaily] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [range, setRange] = useState("30d");

  useEffect(() => {
    const daysMap = { "7d": 7, "30d": 30, "90d": 90 };
    const days = daysMap[range] || 30;
    Promise.all([
      api.get(`/reports/daily?days=${days}`),
      api.get(`/reports/monthly?days=${days}`),
      api.get(`/reports/top-products?days=${days}`),
      api.get("/invoices"),
    ])
      .then(([d, m, t, inv]) => {
        setDaily(d.data);
        setMonthly(m.data);
        setTopProducts(t.data);
        setInvoices(inv.data);
      })
      .catch(() => {});
  }, [range]);

  const kpis = useMemo(() => {
    const revenue = invoices.reduce((s, i) => s + (i.grandTotal || 0), 0);
    const count = invoices.length;
    const avg = count ? Math.round(revenue / count) : 0;
    return {
      revenue: `₹${revenue.toLocaleString()}`,
      invoices: count,
      avg: `₹${avg.toLocaleString()}`,
    };
  }, [invoices]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Analytics</h1>
          <p className="text-zinc-400 text-sm mt-0.5">Sales &amp; product performance breakdown</p>
        </div>

        {/* Range Filter */}
        <div className="flex gap-1.5 p-1 bg-[#121216] rounded-xl border border-white/10 w-fit">
          {["7d", "30d", "90d"].map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                range === r
                  ? "bg-amber-400 text-zinc-950"
                  : "text-zinc-400 hover:text-white hover:bg-white/5"
              }`}
            >
              Last {r}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <KpiCard title="Total Revenue" value={kpis.revenue} badge="All time" />
        <KpiCard title="Total Invoices" value={kpis.invoices} badge="Issued" />
        <KpiCard title="Avg. Invoice" value={kpis.avg} badge="Per bill" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Daily Sales */}
        <div className="pro-card p-6">
          <h3 className="text-base font-bold text-white mb-5">Daily Sales</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={daily} margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff0d" vertical={false} />
                <XAxis
                  dataKey="_id"
                  stroke="#52525b"
                  tick={{ fill: "#71717a", fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  dy={10}
                />
                <YAxis
                  width={75}
                  stroke="#52525b"
                  tick={{ fill: "#71717a", fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `₹${value}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#18181b",
                    borderColor: "#ffffff1a",
                    borderRadius: "12px",
                    color: "#fafafa",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="total"
                  stroke="#f59e0b"
                  strokeWidth={2.5}
                  dot={{ fill: "#121216", stroke: "#f59e0b", strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, fill: "#f59e0b" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Sales */}
        <div className="pro-card p-6">
          <h3 className="text-base font-bold text-white mb-5">Monthly Sales</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly} margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff0d" vertical={false} />
                <XAxis
                  dataKey="_id"
                  stroke="#52525b"
                  tick={{ fill: "#71717a", fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  dy={10}
                />
                <YAxis
                  width={75}
                  stroke="#52525b"
                  tick={{ fill: "#71717a", fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `₹${value}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#18181b",
                    borderColor: "#ffffff1a",
                    borderRadius: "12px",
                    color: "#fafafa",
                  }}
                  cursor={{ fill: "#ffffff08" }}
                />
                <Bar dataKey="total" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Products */}
      <div className="pro-card p-6">
        <h3 className="text-base font-bold text-white mb-5">Top Products by Revenue</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topProducts} margin={{ left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff0d" vertical={false} />
              <XAxis
                dataKey="_id"
                stroke="#52525b"
                tick={{ fill: "#71717a", fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                dy={10}
              />
              <YAxis
                width={75}
                stroke="#52525b"
                tick={{ fill: "#71717a", fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => `₹${value}`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#18181b",
                  borderColor: "#ffffff1a",
                  borderRadius: "12px",
                  color: "#fafafa",
                }}
                cursor={{ fill: "#ffffff08" }}
              />
              <Bar dataKey="revenue" fill="#f59e0b" radius={[6, 6, 0, 0]} maxBarSize={56} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
