import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import {
  ResponsiveContainer,
  LineChart, Line,
  BarChart, Bar,
  XAxis, YAxis, Tooltip, CartesianGrid
} from "recharts";

const KpiCard = ({ title, value, accent }) => (
  <div className="relative overflow-hidden glass-card p-6 group">
    <div className={`absolute -top-10 -right-10 h-32 w-32 rounded-full blur-3xl opacity-50 group-hover:opacity-100 transition-opacity duration-500 ${accent}`} />
    <p className="text-sm font-medium text-gray-400">{title}</p>
    <h3 className="mt-2 text-4xl font-extrabold text-white">{value}</h3>
  </div>
);

export default function Reports() {
  const [daily, setDaily] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [invoices, setInvoices] = useState([]);

  // UI-only date filter (ready for backend params later)
  const [range, setRange] = useState("30d"); // 7d | 30d | 90d

  useEffect(() => {
    Promise.all([
      api.get("/reports/daily"),
      api.get("/reports/monthly"),
      api.get("/reports/top-products"),
      api.get("/invoices"),
    ]).then(([d, m, t, inv]) => {
      setDaily(d.data);
      setMonthly(m.data);
      setTopProducts(t.data);
      setInvoices(inv.data);
    });
  }, []);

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
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400">Reports</h1>
          <p className="text-gray-400 text-sm mt-1">Sales & performance analytics</p>
        </div>

        {/* Range Filter (UI-ready) */}
        <div className="flex gap-2 p-1 bg-white/5 rounded-xl border border-white/5">
          {["7d", "30d", "90d"].map(r => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition-all
                ${range === r
                  ? "bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg"
                  : "text-gray-400 hover:text-white hover:bg-white/5"}`}
            >
              Last {r}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <KpiCard title="Total Revenue" value={kpis.revenue} accent="bg-blue-500" />
        <KpiCard title="Invoices" value={kpis.invoices} accent="bg-purple-500" />
        <KpiCard title="Avg. Invoice" value={kpis.avg} accent="bg-emerald-500" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Daily Sales */}
        <div className="glass-card p-6">
          <h3 className="text-lg font-bold text-white mb-6">Daily Sales</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={daily} margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff0a" vertical={false} />
                <XAxis dataKey="_id" stroke="#6b7280" tick={{ fill: '#9ca3af', fontSize: 12 }} tickLine={false} axisLine={false} dy={10} />
                <YAxis width={80} stroke="#6b7280" tick={{ fill: '#9ca3af', fontSize: 12 }} tickLine={false} axisLine={false} tickFormatter={(value) => `₹${value}`} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#030712', borderColor: '#ffffff1a', borderRadius: '12px', color: '#fff' }}
                  itemStyle={{ color: '#60a5fa' }}
                />
                <Line
                  type="monotone"
                  dataKey="total"
                  stroke="#60a5fa"
                  strokeWidth={3}
                  dot={{ fill: '#030712', stroke: '#60a5fa', strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, fill: '#60a5fa' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Sales */}
        <div className="glass-card p-6">
          <h3 className="text-lg font-bold text-white mb-6">Monthly Sales</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly} margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff0a" vertical={false} />
                <XAxis dataKey="_id" stroke="#6b7280" tick={{ fill: '#9ca3af', fontSize: 12 }} tickLine={false} axisLine={false} dy={10} />
                <YAxis width={80} stroke="#6b7280" tick={{ fill: '#9ca3af', fontSize: 12 }} tickLine={false} axisLine={false} tickFormatter={(value) => `₹${value}`} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#030712', borderColor: '#ffffff1a', borderRadius: '12px', color: '#fff' }}
                  itemStyle={{ color: '#a78bfa' }}
                  cursor={{ fill: '#ffffff05' }}
                />
                <Bar dataKey="total" fill="#a78bfa" radius={[6, 6, 0, 0]} maxBarSize={50} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Products */}
      <div className="glass-card p-6">
        <h3 className="text-lg font-bold text-white mb-6">Top Products by Revenue</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topProducts} margin={{ left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff0a" vertical={false} />
              <XAxis dataKey="_id" stroke="#6b7280" tick={{ fill: '#9ca3af', fontSize: 12 }} tickLine={false} axisLine={false} dy={10} />
              <YAxis width={80} stroke="#6b7280" tick={{ fill: '#9ca3af', fontSize: 12 }} tickLine={false} axisLine={false} tickFormatter={(value) => `₹${value}`} />
              <Tooltip 
                  contentStyle={{ backgroundColor: '#030712', borderColor: '#ffffff1a', borderRadius: '12px', color: '#fff' }}
                  itemStyle={{ color: '#34d399' }}
                  cursor={{ fill: '#ffffff05' }}
              />
              <Bar dataKey="revenue" fill="#34d399" radius={[6, 6, 0, 0]} maxBarSize={60} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
