import { useCallback, useEffect, useState } from "react";
import axios from "../api/axios";
import {
  KeyRound,
  LogOut,
  Copy,
  Check,
  ShieldCheck,
  Trash2,
  Lock,
  User,
  Search,
  Download,
  RefreshCw,
  Edit3,
  MessageCircle,
  Ban,
  CheckCircle2,
  Users,
  BookOpen,
  UserPlus,
  X,
  Plus,
  LayoutDashboard,
  IndianRupee,
  DollarSign,
  Clock,
} from "lucide-react";
import BrandLogo from "../components/BrandLogo";

const ADMIN_TOKEN_KEY = "softgenz_roshinth_admin_token";

const PLAN_OPTIONS = [
  { code: "30D", label: "30-Day Trial (₹500 / $9)", inr: 500, usd: 9 },
  { code: "3M", label: "3 Months (₹1,299 / $24)", inr: 1299, usd: 24 },
  { code: "6M", label: "6 Months (₹2,299 / $45)", inr: 2299, usd: 45 },
  { code: "1Y", label: "1 Year (₹3,999 / $79)", inr: 3999, usd: 79 },
  { code: "LT", label: "Lifetime - One-Time Pay (₹9,999 / $199)", inr: 9999, usd: 199 },
];

export default function RoshinthAdmin() {
  const [adminToken, setAdminToken] = useState(() => sessionStorage.getItem(ADMIN_TOKEN_KEY) || "");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  const [activeTab, setActiveTab] = useState("licenses");

  // Generator state
  const [shopName, setShopName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [shopGstin, setShopGstin] = useState("");
  const [machineId, setMachineId] = useState("");
  const [remoteId, setRemoteId] = useState("");
  const [supportNotes, setSupportNotes] = useState("");
  const [whiteLabel, setWhiteLabel] = useState(false);
  const [notes, setNotes] = useState("");
  const [planCode, setPlanCode] = useState("1Y");
  const [currency, setCurrency] = useState("INR");
  const [paymentStatus, setPaymentStatus] = useState("Paid");
  const [amountPaid, setAmountPaid] = useState("3999");
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState("");
  const [generated, setGenerated] = useState(null);
  const [copiedKey, setCopiedKey] = useState("");

  // Licenses & Stats
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    revoked: 0,
    expiringSoon: 0,
    inrRevenue: 0,
    usdRevenue: 0,
  });
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState("all");
  const [history, setHistory] = useState([]);

  // Edit / Renew Modal
  const [editItem, setEditItem] = useState(null);
  const [renewItem, setRenewItem] = useState(null);
  const [renewForm, setRenewForm] = useState({ planCode: "1Y", machineId: "", amountPaid: "", paymentStatus: "Paid" });
  const [modalError, setModalError] = useState("");

  // Verify Key
  const [verifyInput, setVerifyInput] = useState("");
  const [verifyResult, setVerifyResult] = useState(null);

  // Web Users
  const [webUsers, setWebUsers] = useState([]);
  const [newUser, setNewUser] = useState({ name: "", email: "", password: "", role: "staff" });
  const [userMsg, setUserMsg] = useState("");

  const handleLogout = useCallback(() => {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    setPassword("");
    setAdminToken("");
  }, []);

  const authHeaders = useCallback(
    () => ({ headers: { Authorization: `Bearer ${adminToken}` } }),
    [adminToken]
  );

  const fetchHistory = useCallback(async () => {
    if (!adminToken) return;
    try {
      const res = await axios.get("/admin/keys", {
        params: {
          ...(search.trim() ? { search: search.trim() } : {}),
          filter: filterMode,
        },
        ...authHeaders(),
      });
      setHistory(res.data?.items || []);
      if (res.data?.stats) setStats(res.data.stats);
    } catch (err) {
      if (err.response?.status === 401) handleLogout();
    }
  }, [adminToken, search, filterMode, authHeaders, handleLogout]);

  const fetchWebUsers = useCallback(async () => {
    if (!adminToken) return;
    try {
      const res = await axios.get("/admin/web-users", authHeaders());
      setWebUsers(res.data || []);
    } catch (err) {
      if (err.response?.status === 401) handleLogout();
    }
  }, [adminToken, authHeaders, handleLogout]);

  useEffect(() => {
    if (adminToken) fetchHistory();
  }, [adminToken, fetchHistory]);

  useEffect(() => {
    if (adminToken && activeTab === "users") fetchWebUsers();
  }, [adminToken, activeTab, fetchWebUsers]);

  const syncDefaultAmount = (nextPlan, nextCurrency, nextPayStatus) => {
    if (nextPayStatus === "Free") {
      setAmountPaid("0");
      return;
    }
    const found = PLAN_OPTIONS.find((p) => p.code === nextPlan);
    if (found) setAmountPaid(String(nextCurrency === "USD" ? found.usd : found.inr));
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      setLoginLoading(true);
      setLoginError("");
      const res = await axios.post("/admin/login", { username, password });
      sessionStorage.setItem(ADMIN_TOKEN_KEY, res.data.token);
      setAdminToken(res.data.token);
    } catch (err) {
      setLoginError(err.response?.data?.msg || "Invalid admin username or password.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    try {
      setGenLoading(true);
      setGenError("");
      const res = await axios.post(
        "/admin/generate-key",
        {
          shopName,
          customerPhone,
          shopGstin,
          machineId,
          remoteId,
          supportNotes,
          whiteLabel,
          notes,
          planCode,
          currency,
          paymentStatus,
          amountPaid: Number(amountPaid) || 0,
        },
        authHeaders()
      );
      setGenerated(res.data);
      setShopName("");
      setCustomerPhone("");
      setShopGstin("");
      setMachineId("");
      setRemoteId("");
      setSupportNotes("");
      setWhiteLabel(false);
      setNotes("");
      fetchHistory();
    } catch (err) {
      if (err.response?.status === 401) handleLogout();
      else setGenError(err.response?.data?.msg || "Failed to generate key");
    } finally {
      setGenLoading(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editItem) return;
    try {
      setModalError("");
      await axios.put(
        `/admin/keys/${editItem._id}`,
        {
          shopName: editItem.shopName,
          customerPhone: editItem.customerPhone,
          shopGstin: editItem.shopGstin || "",
          remoteId: editItem.remoteId || "",
          amcExpiresAt: editItem.amcExpiresAt || null,
          supportNotes: editItem.supportNotes || "",
          whiteLabel: Boolean(editItem.whiteLabel),
          notes: editItem.notes,
          amountPaid: Number(editItem.amountPaid) || 0,
          currency: editItem.currency || "INR",
          paymentStatus: editItem.paymentStatus || "Paid",
          status: editItem.status || "Active",
        },
        authHeaders()
      );
      setEditItem(null);
      fetchHistory();
    } catch (err) {
      setModalError(err.response?.data?.msg || "Failed to update license");
    }
  };

  const handleRenewSubmit = async (e) => {
    e.preventDefault();
    if (!renewItem) return;
    try {
      setModalError("");
      const res = await axios.post(`/admin/keys/${renewItem._id}/renew`, renewForm, authHeaders());
      setGenerated(res.data);
      setRenewItem(null);
      setActiveTab("generate");
      fetchHistory();
    } catch (err) {
      setModalError(err.response?.data?.msg || "Failed to renew license");
    }
  };

  const handleToggleStatus = async (item) => {
    const nextStatus = item.status === "Revoked" ? "Active" : "Revoked";
    await axios.put(`/admin/keys/${item._id}`, { status: nextStatus }, authHeaders());
    fetchHistory();
  };

  const handleDeleteKey = async (id) => {
    await axios.delete(`/admin/keys/${id}`, authHeaders());
    fetchHistory();
  };

  const handleCopy = (key) => {
    navigator.clipboard.writeText(key);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 1500);
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post("/admin/verify-key", { key: verifyInput }, authHeaders());
      setVerifyResult(res.data);
    } catch (err) {
      if (err.response?.status === 401) handleLogout();
      else setVerifyResult({ ok: false, msg: err.response?.data?.msg || "Verification failed" });
    }
  };

  const exportLicensesCSV = () => {
    const lines = [
      ["Shop Name", "Phone", "Plan", "Key", "Machine ID", "Amount", "Currency", "Payment", "Status", "Expires At", "Notes"].join(","),
      ...history.map((k) =>
        [
          `"${String(k.shopName || "").replace(/"/g, '""')}"`,
          k.customerPhone || "",
          k.plan || "",
          k.key || "",
          k.machineId || "Any PC",
          k.amountPaid || 0,
          k.currency || "INR",
          k.paymentStatus || "Paid",
          k.status || "Active",
          k.expiresAt ? new Date(k.expiresAt).toISOString().slice(0, 10) : "Lifetime",
          `"${String(k.notes || "").replace(/"/g, '""')}"`,
        ].join(",")
      ),
    ].join("\n");
    const blob = new Blob([lines], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `softgenz-licenses-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getWhatsAppSendUrl = (item) => {
    const digits = String(item.customerPhone || "").replace(/\D/g, "");
    const phone = digits.length === 10 ? `91${digits}` : digits;
    const text = `Hi ${item.shopName}, here is your SoftGenz (${item.plan}) Activation Key:\n\n${item.key}\n\n${
      item.machineId ? `Locked to Machine ID: ${item.machineId}\n` : ""
    }Open SoftGenz on your PC and enter this key to activate.`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  };

  const downloadLicenseConfig = (item) => {
    const config = {
      licenseKey: item.key,
      shopName: item.shopName || "",
      shopGstin: item.shopGstin || "",
      shopAddress: item.shopAddress || "",
      shopPhone: item.customerPhone || "",
      whiteLabel: Boolean(item.whiteLabel),
    };
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const slug = String(item.shopName || "shop").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    a.download = `license-config-${slug}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateWebUser = async (e) => {
    e.preventDefault();
    try {
      setUserMsg("");
      await axios.post("/admin/web-users", newUser, authHeaders());
      setNewUser({ name: "", email: "", password: "", role: "staff" });
      setUserMsg("Web user created successfully.");
      fetchWebUsers();
    } catch (err) {
      setUserMsg(err.response?.data?.msg || "Failed to create user");
    }
  };

  const handleResetDemoUser = async () => {
    const res = await axios.post("/admin/reset-demo-user", {}, authHeaders());
    setUserMsg(res.data?.msg || "Demo user reset.");
    fetchWebUsers();
  };

  const handleDeleteWebUser = async (id) => {
    await axios.delete(`/admin/web-users/${id}`, authHeaders());
    fetchWebUsers();
  };

  const inputCls =
    "w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 placeholder:text-slate-500 text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20";

  if (!adminToken) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#09090b] text-slate-100 px-4">
        <div className="w-full max-w-[400px]">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center p-2.5 rounded-2xl bg-slate-900 border border-slate-800 mb-3 shadow-md">
              <BrandLogo size={38} />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              Soft<span className="text-indigo-400">Genz</span> Admin Console
            </h1>
            <p className="text-slate-400 text-sm mt-1">Sign in to manage customer licenses &amp; keys</p>
          </div>

          <div className="rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-7">
            {loginError && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-xs text-center font-semibold">
                {loginError}
              </div>
            )}
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Admin Username
                </label>
                <div className="relative">
                  <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={username}
                    placeholder="Admin username"
                    className={`${inputCls} !pl-10`}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="password"
                    value={password}
                    placeholder="••••••••"
                    className={`${inputCls} !pl-10`}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full py-3 rounded-xl font-bold text-sm bg-indigo-600 text-white hover:bg-indigo-500 transition-colors disabled:opacity-50 shadow-sm"
              >
                {loginLoading ? "Signing in..." : "Sign In to Console"}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: "licenses", label: "Licenses Overview", icon: LayoutDashboard },
    { id: "generate", label: "New License Key", icon: Plus },
    { id: "users", label: "Web Users & Demo", icon: Users },
    { id: "guide", label: "Verify & Key Guide", icon: BookOpen },
  ];

  return (
    <div className="min-h-screen bg-[#09090b] text-slate-100 flex flex-col lg:flex-row">
      {/* Left Sidebar */}
      <aside className="lg:w-64 bg-slate-900 text-slate-200 flex flex-col justify-between shrink-0 border-b lg:border-b-0 lg:border-r border-slate-800">
        <div>
          <div className="px-5 py-5 flex items-center justify-between lg:justify-start gap-3 border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              <BrandLogo size={32} />
              <div>
                <div className="text-base font-extrabold text-white leading-tight">
                  Soft<span className="text-indigo-400">Genz</span>
                </div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                  Owner Console
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 text-xs font-semibold text-slate-200"
            >
              <LogOut size={13} /> Logout
            </button>
          </div>

          <nav className="p-3 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors text-left ${
                    active
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-slate-400 hover:text-white hover:bg-slate-800/70"
                  }`}
                >
                  <Icon size={15} className="shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t border-slate-800">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors"
          >
            <LogOut size={14} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 min-w-0 p-4 sm:p-7 space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Manage customer licenses, white-label configs, AMC dates &amp; web accounts
            </p>
          </div>

          <div className="flex items-center gap-2">
            {activeTab !== "generate" && (
              <button
                type="button"
                onClick={() => setActiveTab("generate")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-sm"
              >
                <Plus size={14} />
                New License Key
              </button>
            )}
            <button
              type="button"
              onClick={exportLicensesCSV}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-bold"
            >
              <Download size={14} />
              Export CSV
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex items-start justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Issued</p>
              <p className="text-2xl font-extrabold text-white mt-1">{stats.total}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">{stats.active} active • {stats.revoked} revoked</p>
            </div>
            <div className="p-2.5 rounded-xl bg-indigo-500/15 text-indigo-400">
              <KeyRound size={18} />
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex items-start justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Expiring (15d)</p>
              <p className="text-2xl font-extrabold text-amber-400 mt-1">{stats.expiringSoon}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Renewal follow-ups</p>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-400">
              <Clock size={18} />
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex items-start justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">INR Revenue</p>
              <p className="text-2xl font-extrabold text-emerald-400 mt-1">
                ₹{Number(stats.inrRevenue || 0).toLocaleString("en-IN")}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Paid INR licenses</p>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-400">
              <IndianRupee size={18} />
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex items-start justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">USD Revenue</p>
              <p className="text-2xl font-extrabold text-sky-400 mt-1">
                ${Number(stats.usdRevenue || 0).toLocaleString("en-US")}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Paid USD licenses</p>
            </div>
            <div className="p-2.5 rounded-xl bg-sky-500/15 text-sky-400">
              <DollarSign size={18} />
            </div>
          </div>
        </div>

        {/* TAB: LICENSES OVERVIEW */}
        {activeTab === "licenses" && (
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "all", label: "All" },
                  { id: "active", label: "Active" },
                  { id: "expiring", label: "Expiring Soon" },
                  { id: "pending", label: "Pending Pay" },
                  { id: "revoked", label: "Revoked" },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilterMode(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      filterMode === f.id
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-800 text-slate-400 hover:text-white"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full md:w-72">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search shop, phone, key..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {history.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <p className="text-sm text-slate-400">No licenses match this filter yet.</p>
                <button
                  type="button"
                  onClick={() => setActiveTab("generate")}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
                >
                  <Plus size={14} /> Issue Your First License
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {history.map((item) => {
                  const isRevoked = item.status === "Revoked";
                  const isExpired = item.expiresAt && new Date(item.expiresAt) < new Date();
                  return (
                    <div
                      key={item._id}
                      className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-500/40 transition-colors"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-white">{item.shopName}</span>
                          {item.customerPhone && (
                            <span className="text-xs text-slate-400 font-mono">{item.customerPhone}</span>
                          )}
                          <span className="text-[10px] uppercase px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-300 font-bold">
                            {item.plan}
                          </span>
                          <span
                            className={`text-[10px] uppercase px-2 py-0.5 rounded-md font-bold ${
                              isRevoked
                                ? "bg-red-500/15 text-red-400"
                                : isExpired
                                ? "bg-slate-800 text-slate-400"
                                : "bg-emerald-500/15 text-emerald-400"
                            }`}
                          >
                            {isRevoked ? "Revoked" : isExpired ? "Expired" : "Active"}
                          </span>
                          <span className="text-[10px] uppercase px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-slate-300 font-bold">
                            {item.paymentStatus} ({item.currency === "USD" ? "$" : "₹"}
                            {item.amountPaid || 0})
                          </span>
                          {item.whiteLabel && (
                            <span className="text-[10px] uppercase px-2 py-0.5 rounded-md bg-violet-500/15 text-violet-300 font-bold">
                              White-Label
                            </span>
                          )}
                        </div>

                        <p className="font-mono text-xs font-bold text-indigo-400">{item.key}</p>
                        <p className="text-[11px] text-slate-400">
                          {item.machineId ? `Machine: ${item.machineId}` : "Any PC"} •{" "}
                          {item.expiresAt
                            ? `Expires: ${new Date(item.expiresAt).toLocaleDateString()}`
                            : "Never Expires"}
                          {item.amcExpiresAt ? ` • AMC: ${new Date(item.amcExpiresAt).toLocaleDateString()}` : ""}
                          {item.remoteId ? ` • Remote: ${item.remoteId}` : ""}
                          {item.supportNotes ? ` • ${item.supportNotes}` : ""}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => downloadLicenseConfig(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 text-xs font-bold text-indigo-300"
                          title="Download license-config.json"
                        >
                          <Download size={12} /> Config
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopy(item.key)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 text-xs font-semibold text-slate-200"
                        >
                          {copiedKey === item.key ? "Copied" : "Copy"}
                        </button>
                        {item.customerPhone && (
                          <a
                            href={getWhatsAppSendUrl(item)}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400"
                            title="Send on WhatsApp"
                          >
                            <MessageCircle size={14} />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setModalError("");
                            setEditItem({ ...item });
                          }}
                          className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-300"
                          title="Edit"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setModalError("");
                            setRenewItem(item);
                            setRenewForm({
                              planCode: item.planCode || "1Y",
                              machineId: item.machineId || "",
                              amountPaid: String(item.amountPaid || 0),
                              paymentStatus: "Paid",
                            });
                          }}
                          className="p-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-400"
                          title="Renew / Transfer PC"
                        >
                          <RefreshCw size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(item)}
                          className={`p-1.5 rounded-lg ${
                            isRevoked
                              ? "bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25"
                              : "bg-amber-500/15 text-amber-400 hover:bg-amber-500/25"
                          }`}
                          title={isRevoked ? "Re-activate" : "Revoke"}
                        >
                          {isRevoked ? <CheckCircle2 size={14} /> : <Ban size={14} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteKey(item._id)}
                          className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-400"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB: NEW LICENSE KEY */}
        {activeTab === "generate" && (
          <div className="space-y-5">
            {generated && (
              <div className="rounded-2xl bg-indigo-500/10 border border-indigo-500/30 p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                    Key Generated - {generated.shopName} ({generated.plan})
                  </p>
                  <p className="font-mono text-lg font-extrabold text-white mt-1">{generated.key}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => downloadLicenseConfig(generated)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
                  >
                    <Download size={14} /> Download Config
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(generated.key)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-xs font-bold"
                  >
                    {copiedKey === generated.key ? <Check size={14} /> : <Copy size={14} />}
                    {copiedKey === generated.key ? "Copied" : "Copy Key"}
                  </button>
                  {generated.customerPhone && (
                    <a
                      href={getWhatsAppSendUrl(generated)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                    >
                      <MessageCircle size={14} /> Send WhatsApp
                    </a>
                  )}
                </div>
              </div>
            )}

            <form onSubmit={handleGenerate} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left Card: Shop & License */}
              <div className="lg:col-span-6 rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4">
                <h2 className="text-sm font-extrabold text-white border-b border-slate-800 pb-3">
                  1. Shop &amp; License Details
                </h2>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                    Customer / Shop Name
                  </label>
                  <input
                    type="text"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="e.g. Sri Lakshmi Supermart"
                    className={inputCls}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                      Phone / WhatsApp
                    </label>
                    <input
                      type="text"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="9876543210"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                      Shop GSTIN (Optional)
                    </label>
                    <input
                      type="text"
                      value={shopGstin}
                      onChange={(e) => setShopGstin(e.target.value.toUpperCase())}
                      placeholder="33ABCDE1234F1Z5"
                      className={`${inputCls} font-mono uppercase`}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                      License Plan
                    </label>
                    <select
                      value={planCode}
                      onChange={(e) => {
                        setPlanCode(e.target.value);
                        syncDefaultAmount(e.target.value, currency, paymentStatus);
                      }}
                      className={inputCls}
                    >
                      {PLAN_OPTIONS.map((p) => (
                        <option key={p.code} value={p.code}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                      Machine ID (PC Lock)
                    </label>
                    <input
                      type="text"
                      value={machineId}
                      onChange={(e) => setMachineId(e.target.value.toUpperCase())}
                      placeholder="Leave blank for Any PC"
                      className={`${inputCls} font-mono uppercase`}
                    />
                  </div>
                </div>
              </div>

              {/* Right Card: Payment, Support & White-Label */}
              <div className="lg:col-span-6 rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4 flex flex-col justify-between">
                <div className="space-y-4">
                  <h2 className="text-sm font-extrabold text-white border-b border-slate-800 pb-3">
                    2. Payment, Support &amp; Branding
                  </h2>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                        Payment
                      </label>
                      <select
                        value={paymentStatus}
                        onChange={(e) => {
                          setPaymentStatus(e.target.value);
                          syncDefaultAmount(planCode, currency, e.target.value);
                        }}
                        className={inputCls}
                      >
                        <option value="Paid">Paid</option>
                        <option value="Pending">Pending</option>
                        <option value="Free">Free</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                        Currency
                      </label>
                      <select
                        value={currency}
                        onChange={(e) => {
                          setCurrency(e.target.value);
                          syncDefaultAmount(planCode, e.target.value, paymentStatus);
                        }}
                        className={inputCls}
                      >
                        <option value="INR">INR ₹</option>
                        <option value="USD">USD $</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                        Amount
                      </label>
                      <input
                        type="number"
                        value={amountPaid}
                        onChange={(e) => setAmountPaid(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                        AnyDesk / RustDesk ID
                      </label>
                      <input
                        type="text"
                        value={remoteId}
                        onChange={(e) => setRemoteId(e.target.value)}
                        placeholder="1 234 567 890"
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                        Payment / City Notes
                      </label>
                      <input
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="UPI / Chennai"
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                      Support / Hardware Notes
                    </label>
                    <input
                      type="text"
                      value={supportNotes}
                      onChange={(e) => setSupportNotes(e.target.value)}
                      placeholder="e.g. 80mm TVS thermal printer + USB scanner"
                      className={inputCls}
                    />
                  </div>

                  <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={whiteLabel}
                      onChange={(e) => setWhiteLabel(e.target.checked)}
                      className="h-4 w-4 accent-indigo-500"
                    />
                    <span>
                      <strong className="text-white">White-Label Receipts</strong> - Hide &ldquo;Powered by SoftGenz&rdquo; on printed bills
                    </span>
                  </label>
                </div>

                {genError && <p className="text-xs font-semibold text-red-400">{genError}</p>}

                <button
                  type="submit"
                  disabled={genLoading}
                  className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm transition-colors disabled:opacity-50 shadow-sm"
                >
                  {genLoading ? "Generating..." : "Generate Activation Key"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB: WEB USERS & DEMO */}
        {activeTab === "users" && (
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-white">Web Demo &amp; Staff Users</h2>
                <p className="text-xs text-slate-400">
                  Manage MongoDB web accounts or reset the public demo login
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetDemoUser}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs"
              >
                <RefreshCw size={13} />
                Reset Demo Account (demo123)
              </button>
            </div>

            {userMsg && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-semibold">
                {userMsg}
              </div>
            )}

            <form onSubmit={handleCreateWebUser} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <input
                type="text"
                placeholder="Name"
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                className={inputCls}
              />
              <input
                type="email"
                placeholder="Email"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                className={inputCls}
              />
              <input
                type="password"
                placeholder="Password (6+ chars)"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                className={inputCls}
              />
              <div className="flex gap-2">
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                  className={`${inputCls} w-24`}
                >
                  <option value="staff">Staff</option>
                  <option value="admin">Admin</option>
                </select>
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-3"
                >
                  <UserPlus size={13} /> Add
                </button>
              </div>
            </form>

            <div className="space-y-2">
              {webUsers.map((u) => (
                <div
                  key={u._id}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-slate-950 border border-slate-800"
                >
                  <div>
                    <p className="text-xs font-bold text-white">
                      {u.name}
                      <span className="ml-2 text-[10px] uppercase px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300">
                        {u.role}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-400">{u.email}</p>
                  </div>
                  {u.email !== "demo@softgenz.com" && (
                    <button
                      type="button"
                      onClick={() => handleDeleteWebUser(u._id)}
                      className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-400"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: VERIFY & KEY GUIDE */}
        {activeTab === "guide" && (
          <div className="space-y-5">
            <form onSubmit={handleVerify} className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-3">
              <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                <ShieldCheck size={18} className="text-indigo-400" />
                Verify Existing Key
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={verifyInput}
                  onChange={(e) => setVerifyInput(e.target.value)}
                  placeholder="SGZ1-LT-XXXXXXXX-XXXXXXXX or SGZ2-1Y-XXXXXXXX-XXXXXXXX"
                  className={`${inputCls} flex-1 font-mono uppercase`}
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
                >
                  Verify
                </button>
              </div>
              {verifyResult && (
                <p className={`text-xs font-bold ${verifyResult.ok ? "text-emerald-400" : "text-red-400"}`}>
                  {verifyResult.msg}
                </p>
              )}
            </form>

            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4 text-xs text-slate-300 leading-relaxed">
              <h2 className="text-sm font-extrabold text-white">Key &amp; Installation Guide</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/25 space-y-1">
                  <p className="font-bold text-indigo-300">SGZ2 (Machine-ID Locked - Recommended)</p>
                  <p>
                    Use for shop installations. Copy the 8-character <strong>Machine ID</strong> from their activation
                    screen and paste it into <strong>Machine ID (PC Lock)</strong> so the key only works on that PC.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <p className="font-bold text-white">SGZ1 (Any-PC Key)</p>
                  <p>
                    Leave <strong>Machine ID</strong> blank for an unlocked key. Best for quick testing or trusted
                    multi-PC setups.
                  </p>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 space-y-1">
                <p className="font-bold text-emerald-300">1-Click Config Setup + White-Label</p>
                <p>
                  Click <strong>Config</strong> on any customer license to download <code>license-config.json</code>.
                  On their PC, click <strong>Import license-config.json</strong> to apply their key, shop info, and
                  White-Label setting automatically.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* EDIT MODAL */}
      {editItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm px-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-6 space-y-4 relative">
            <button
              type="button"
              onClick={() => setEditItem(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
            >
              <X size={15} />
            </button>
            <h3 className="text-base font-extrabold text-white">Edit License Record</h3>
            {modalError && <p className="text-xs text-red-400">{modalError}</p>}
            <form onSubmit={handleSaveEdit} className="space-y-3">
              <input
                type="text"
                value={editItem.shopName}
                onChange={(e) => setEditItem({ ...editItem, shopName: e.target.value })}
                placeholder="Shop Name"
                className={inputCls}
              />
              <input
                type="text"
                value={editItem.customerPhone || ""}
                onChange={(e) => setEditItem({ ...editItem, customerPhone: e.target.value })}
                placeholder="Phone"
                className={inputCls}
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={editItem.paymentStatus || "Paid"}
                  onChange={(e) => setEditItem({ ...editItem, paymentStatus: e.target.value })}
                  className={inputCls}
                >
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                  <option value="Free">Free</option>
                </select>
                <input
                  type="number"
                  value={editItem.amountPaid ?? 0}
                  onChange={(e) => setEditItem({ ...editItem, amountPaid: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={editItem.shopGstin || ""}
                  onChange={(e) => setEditItem({ ...editItem, shopGstin: e.target.value.toUpperCase() })}
                  placeholder="Shop GSTIN"
                  className={`${inputCls} font-mono uppercase`}
                />
                <input
                  type="text"
                  value={editItem.remoteId || ""}
                  onChange={(e) => setEditItem({ ...editItem, remoteId: e.target.value })}
                  placeholder="AnyDesk / RustDesk ID"
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  AMC Renewal Date
                </label>
                <input
                  type="date"
                  value={editItem.amcExpiresAt ? new Date(editItem.amcExpiresAt).toISOString().slice(0, 10) : ""}
                  onChange={(e) => setEditItem({ ...editItem, amcExpiresAt: e.target.value || null })}
                  className={inputCls}
                />
              </div>
              <input
                type="text"
                value={editItem.supportNotes || ""}
                onChange={(e) => setEditItem({ ...editItem, supportNotes: e.target.value })}
                placeholder="Support / Hardware Notes"
                className={inputCls}
              />
              <input
                type="text"
                value={editItem.notes || ""}
                onChange={(e) => setEditItem({ ...editItem, notes: e.target.value })}
                placeholder="General Notes"
                className={inputCls}
              />
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editItem.whiteLabel)}
                  onChange={(e) => setEditItem({ ...editItem, whiteLabel: e.target.checked })}
                  className="h-4 w-4 accent-indigo-500"
                />
                White-Label (Hide &ldquo;Powered by SoftGenz&rdquo;)
              </label>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm"
              >
                Save Changes
              </button>
            </form>
          </div>
        </div>
      )}

      {/* RENEW / TRANSFER MODAL */}
      {renewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm px-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-6 space-y-4 relative">
            <button
              type="button"
              onClick={() => setRenewItem(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
            >
              <X size={15} />
            </button>
            <div>
              <h3 className="text-base font-extrabold text-white">Renew / Transfer License</h3>
              <p className="text-xs text-slate-400">{renewItem.shopName}</p>
            </div>
            {modalError && <p className="text-xs text-red-400">{modalError}</p>}
            <form onSubmit={handleRenewSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">New Plan</label>
                <select
                  value={renewForm.planCode}
                  onChange={(e) => setRenewForm({ ...renewForm, planCode: e.target.value })}
                  className={inputCls}
                >
                  {PLAN_OPTIONS.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                  Machine ID (Optional PC Lock)
                </label>
                <input
                  type="text"
                  value={renewForm.machineId}
                  onChange={(e) => setRenewForm({ ...renewForm, machineId: e.target.value.toUpperCase() })}
                  placeholder="Leave blank for Any PC"
                  className={`${inputCls} font-mono uppercase`}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={renewForm.paymentStatus}
                  onChange={(e) => setRenewForm({ ...renewForm, paymentStatus: e.target.value })}
                  className={inputCls}
                >
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                  <option value="Free">Free</option>
                </select>
                <input
                  type="number"
                  value={renewForm.amountPaid}
                  onChange={(e) => setRenewForm({ ...renewForm, amountPaid: e.target.value })}
                  placeholder="Amount"
                  className={inputCls}
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm"
              >
                Issue Renewed Key
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
