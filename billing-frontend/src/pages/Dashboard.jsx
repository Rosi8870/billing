import { useEffect, useState } from "react";
import api from "../api/axios";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, ResponsiveContainer
} from "recharts";
import { FileText, Users, Package, IndianRupee, TrendingUp, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

const Card = ({ title, value, subtext, icon: Icon, accent, delay }) => (
  <div 
    className={`relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl p-6 group
      hover:-translate-y-1 hover:bg-white/10 transition-all duration-500 hover:shadow-[0_8px_30px_rgb(0,0,0,0.12)]`}
    style={{ animationDelay: delay }}
  >
    {/* Animated background glow */}
    <div className={`absolute -top-24 -right-24 h-48 w-48 rounded-full blur-[3rem] opacity-40 group-hover:opacity-70 transition-opacity duration-500 ${accent}`} />
    
    <div className="flex justify-between items-start relative z-10">
      <div>
        <p className="text-sm font-medium text-gray-400 group-hover:text-gray-300 transition-colors">{title}</p>
        <h3 className="mt-2 text-3xl font-extrabold text-white tracking-tight">{value}</h3>
        {subtext && (
          <div className="flex items-center gap-1 mt-2 text-xs font-medium text-emerald-400">
            <TrendingUp size={12} />
            <span>{subtext}</span>
          </div>
        )}
      </div>
      <div className={`p-3 rounded-xl bg-white/5 border border-white/10 ${accent.replace('bg-', 'text-').replace('/30', '')}`}>
        <Icon size={20} />
      </div>
    </div>
  </div>
);

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#0b0f1a]/95 backdrop-blur-md border border-white/10 p-4 rounded-xl shadow-2xl">
        <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">{label}</p>
        <p className="text-white font-bold text-lg">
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
  const [kpis, setKpis] = useState({
    revenue: 0,
    invoices: 0,
    products: 0,
    customers: 0,
  });

  useEffect(() => {
    Promise.all([
      api.get("/reports/daily"),
      api.get("/reports/monthly"),
      api.get("/invoices"),
      api.get("/products"),
      api.get("/customers"),
    ]).then(([d, m, inv, prod, cust]) => {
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

      // Get 5 most recent invoices
      setRecentInvoices(invoicesList.slice(0, 5));
    });
  }, []);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400">
            Welcome back, Admin 👋
          </h1>
          <p className="text-gray-400 mt-1">Here is what's happening with your business today.</p>
        </div>
        <Link 
          to="/invoice/create"
          className="hidden md:flex items-center gap-2 bg-gradient-to-r from-blue-500 to-purple-600 px-5 py-2.5 rounded-xl font-semibold text-white shadow-lg hover:shadow-blue-500/25 hover:scale-[1.02] transition-all"
        >
          Create Invoice <ArrowUpRight size={18} />
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <Card title="Total Revenue" value={kpis.revenue} icon={IndianRupee} accent="bg-blue-500/30" delay="0ms" />
        <Card title="Total Invoices" value={kpis.invoices} icon={FileText} accent="bg-purple-500/30" delay="100ms" />
        <Card title="Products Active" value={kpis.products} icon={Package} accent="bg-emerald-500/30" delay="200ms" />
        <Card title="Total Customers" value={kpis.customers} icon={Users} accent="bg-pink-500/30" delay="300ms" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Revenue Overview - Takes up 2 columns */}
        <div className="xl:col-span-2 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-[5rem] -translate-y-1/2 translate-x-1/2 group-hover:bg-blue-500/20 transition-all duration-1000" />
          
          <div className="flex justify-between items-center mb-6 relative z-10">
            <div>
              <h3 className="text-lg font-bold text-white">Revenue Overview</h3>
              <p className="text-sm text-gray-400">Daily sales performance</p>
            </div>
            <select className="bg-white/5 border border-white/10 text-white text-sm rounded-lg px-3 py-1.5 outline-none focus:border-blue-500 transition-colors">
              <option className="bg-[#0b0f1a]">Last 7 days</option>
              <option className="bg-[#0b0f1a]">Last 30 days</option>
            </select>
          </div>
          
          <div className="h-72 w-full relative z-10">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={daily} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" vertical={false} />
                <XAxis dataKey="_id" stroke="#6b7280" tick={{ fill: '#6b7280', fontSize: 12 }} tickLine={false} axisLine={false} dy={10} />
                <YAxis width={80} stroke="#6b7280" tick={{ fill: '#6b7280', fontSize: 12 }} tickLine={false} axisLine={false} tickFormatter={(value) => `₹${value}`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="total" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorTotal)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Performance - Takes up 1 column */}
        <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500/10 rounded-full blur-[5rem] -translate-y-1/2 translate-x-1/2 group-hover:bg-purple-500/20 transition-all duration-1000" />
          
          <div className="mb-6 relative z-10">
            <h3 className="text-lg font-bold text-white">Monthly Trend</h3>
            <p className="text-sm text-gray-400">Sales by month</p>
          </div>
          
          <div className="h-72 w-full relative z-10">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorMonthly" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a855f7" />
                    <stop offset="100%" stopColor="#6366f1" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" vertical={false} />
                <XAxis dataKey="_id" stroke="#6b7280" tick={{ fill: '#6b7280', fontSize: 12 }} tickLine={false} axisLine={false} dy={10} />
                <YAxis width={80} stroke="#6b7280" tick={{ fill: '#6b7280', fontSize: 12 }} tickLine={false} axisLine={false} tickFormatter={(value) => `₹${value}`} />
                <Tooltip cursor={{ fill: '#ffffff05' }} content={<CustomTooltip />} />
                <Bar dataKey="total" fill="url(#colorMonthly)" radius={[6, 6, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Activity Table */}
      <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-white/10 flex justify-between items-center bg-white/[0.02]">
          <h3 className="text-lg font-bold text-white">Recent Invoices</h3>
          <Link to="/invoices" className="text-sm text-blue-400 hover:text-blue-300 font-medium">View All</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/[0.02] text-gray-400 uppercase text-xs tracking-wider">
              <tr>
                <th className="px-6 py-4 font-medium">Invoice No</th>
                <th className="px-6 py-4 font-medium">Customer</th>
                <th className="px-6 py-4 font-medium">Date</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {recentInvoices.map((inv) => (
                <tr key={inv._id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-6 py-4 font-medium text-white">{inv.invoiceNumber}</td>
                  <td className="px-6 py-4 text-gray-300">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center text-blue-300 font-bold border border-white/10">
                        {(inv.customer?.name || "W")[0].toUpperCase()}
                      </div>
                      {inv.customer?.name || "Walk-in Customer"}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-400">{new Date(inv.createdAt).toLocaleDateString()}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border
                      ${inv.status === 'Paid' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 
                        inv.status === 'Overdue' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 
                        'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full mr-1.5 
                        ${inv.status === 'Paid' ? 'bg-emerald-400' : inv.status === 'Overdue' ? 'bg-red-400' : 'bg-yellow-400'}`} 
                      />
                      {inv.status || 'Pending'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-white">₹{inv.grandTotal?.toLocaleString()}</td>
                </tr>
              ))}
              {recentInvoices.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-400">No recent invoices found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
