import { useEffect, useState } from "react";
import api from "../api/axios";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, ResponsiveContainer
} from "recharts";
import { FileText, Users, Package, IndianRupee, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

const Card = ({ title, value, icon, iconClass }) => {
  const IconComp = icon;
  return (
    <div className="pro-card-hover p-6">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">{title}</p>
          <h3 className="mt-2.5 text-2xl font-extrabold text-white font-mono-num tracking-tight">
            {value}
          </h3>
        </div>
        <div className={`p-3 rounded-xl border ${iconClass}`}>
          <IconComp size={20} />
        </div>
      </div>
    </div>
  );
};

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#18181b] border border-white/10 px-3.5 py-2.5 rounded-xl shadow-2xl">
        <p className="text-zinc-400 text-[11px] font-semibold uppercase tracking-wider mb-0.5">
          {label}
        </p>
        <p className="text-amber-400 font-bold text-base font-mono-num">
          ₹{payload[0].value.toLocaleString()}
        </p>
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const [daily, setDaily] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [recentInvoices, setRecentInvoices] = useState([]);
  const [daysRange, setDaysRange] = useState(7);
  const [kpis, setKpis] = useState({
    revenue: "₹0",
    invoices: 0,
    products: 0,
    customers: 0,
  });

  useEffect(() => {
    Promise.all([
      api.get(`/reports/daily?days=${daysRange}`),
      api.get("/reports/monthly"),
      api.get("/invoices"),
      api.get("/products"),
      api.get("/customers"),
    ])
      .then(([d, m, inv, prod, cust]) => {
        setDaily(d.data);
        setMonthly(m.data);

        const invoicesList = inv.data || [];
        const revenue = invoicesList.reduce((s, i) => s + (i.grandTotal || 0), 0);

        setKpis({
          revenue: `₹${revenue.toLocaleString()}`,
          invoices: invoicesList.length,
          products: prod.data.length,
          customers: cust.data.length,
        });

        setRecentInvoices(invoicesList.slice(0, 5));
      })
      .catch(() => {});
  }, [daysRange]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">
            Executive Overview
          </h1>
          <p className="text-zinc-400 text-sm mt-0.5">
            Track revenue, recent invoices, and stock health at a glance.
          </p>
        </div>
        <Link
          to="/invoice/create"
          className="inline-flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 px-5 py-2.5 rounded-xl font-bold text-sm text-zinc-950 transition-all"
        >
          Open POS Terminal <ArrowUpRight size={17} />
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <Card
          title="Total Revenue"
          value={kpis.revenue}
          icon={IndianRupee}
          iconClass="bg-amber-400/10 border-amber-400/20 text-amber-400"
        />
        <Card
          title="Total Invoices"
          value={kpis.invoices}
          icon={FileText}
          iconClass="bg-white/5 border-white/10 text-zinc-200"
        />
        <Card
          title="Active Products"
          value={kpis.products}
          icon={Package}
          iconClass="bg-emerald-400/10 border-emerald-400/20 text-emerald-400"
        />
        <Card
          title="Total Customers"
          value={kpis.customers}
          icon={Users}
          iconClass="bg-sky-400/10 border-sky-400/20 text-sky-400"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Revenue Overview */}
        <div className="xl:col-span-2 pro-card p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-base font-bold text-white">Revenue Overview</h3>
              <p className="text-xs text-zinc-500">Daily sales performance</p>
            </div>
            <select
              value={daysRange}
              onChange={(e) => setDaysRange(Number(e.target.value))}
              className="bg-[#09090b] border border-white/10 text-zinc-200 text-xs font-semibold rounded-lg px-3 py-1.5 outline-none focus:border-amber-400 transition-colors"
            >
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
            </select>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={daily} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorGold" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                </defs>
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
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#f59e0b"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorGold)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Performance */}
        <div className="pro-card p-6">
          <div className="mb-6">
            <h3 className="text-base font-bold text-white">Monthly Trend</h3>
            <p className="text-xs text-zinc-500">Sales by month</p>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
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
                <Tooltip cursor={{ fill: "#ffffff08" }} content={<CustomTooltip />} />
                <Bar dataKey="total" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Activity Table */}
      <div className="pro-card overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.07] flex justify-between items-center bg-white/[0.02]">
          <h3 className="text-base font-bold text-white">Recent Invoices</h3>
          <Link to="/invoices" className="text-xs font-semibold text-amber-400 hover:text-amber-300">
            View All &rarr;
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/[0.02] text-zinc-500 uppercase text-[11px] font-bold tracking-wider border-b border-white/[0.07]">
              <tr>
                <th className="px-6 py-3.5">Invoice No</th>
                <th className="px-6 py-3.5">Customer</th>
                <th className="px-6 py-3.5">Date</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {recentInvoices.map((inv) => (
                <tr key={inv._id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-6 py-3.5 font-semibold text-white font-mono-num">
                    {inv.invoiceNumber}
                  </td>
                  <td className="px-6 py-3.5 text-zinc-300">
                    <div className="flex items-center gap-2.5">
                      <div className="h-7 w-7 rounded-lg bg-white/5 text-amber-400 flex items-center justify-center text-xs font-bold border border-white/10">
                        {(inv.customer?.name || "W")[0].toUpperCase()}
                      </div>
                      <span className="font-medium">{inv.customer?.name || "Walk-in Customer"}</span>
                    </div>
                  </td>
                  <td className="px-6 py-3.5 text-zinc-500">
                    {new Date(inv.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-3.5">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                        inv.status === "Paid"
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                          : inv.status === "Overdue"
                          ? "bg-red-500/10 text-red-400 border-red-500/20"
                          : "bg-amber-400/10 text-amber-400 border-amber-400/20"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                          inv.status === "Paid"
                            ? "bg-emerald-400"
                            : inv.status === "Overdue"
                            ? "bg-red-400"
                            : "bg-amber-400"
                        }`}
                      />
                      {inv.status || "Pending"}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-right font-bold text-white font-mono-num">
                    ₹{inv.grandTotal?.toLocaleString()}
                  </td>
                </tr>
              ))}
              {recentInvoices.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-zinc-500">
                    No recent invoices found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
