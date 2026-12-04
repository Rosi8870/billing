import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/authContextObject";
import api from "../api/axios";
import BrandLogo from "./BrandLogo";
import {
  ChevronDown,
  LogOut,
  User,
  Bell,
  Search,
  AlertTriangle,
  Receipt,
  Package,
  Users,
  Menu,
  X,
  LayoutDashboard,
  ScanBarcode,
  BarChart3,
  Settings as SettingsIcon,
} from "lucide-react";

const NAV_ITEMS = [
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "POS", path: "/invoice/create", icon: ScanBarcode },
  { name: "Invoices", path: "/invoices", icon: Receipt },
  { name: "Products", path: "/products", icon: Package },
  { name: "Customers", path: "/customers", icon: Users },
  { name: "Analytics", path: "/reports", icon: BarChart3 },
  { name: "Settings", path: "/settings", icon: SettingsIcon },
];

export default function Topbar() {
  const { logout, user } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchRef = useRef(null);

  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [now] = useState(() => Date.now());
  const [readIds, setReadIds] = useState(() => {
    try {
      const raw = localStorage.getItem("readNotifications");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.get("/products"), api.get("/customers"), api.get("/invoices")])
      .then(([p, c, i]) => {
        if (!cancelled) {
          setProducts(p.data || []);
          setCustomers(c.data || []);
          setInvoices(i.data || []);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const notifications = useMemo(() => {
    const list = [];
    products
      .filter((p) => Number(p.stock) <= (p.lowStockThreshold ?? 10))
      .forEach((p) => {
        list.push({
          id: `stock-${p._id}`,
          title: `Low stock: ${p.name}`,
          detail: `${p.stock} left`,
          path: "/products",
          type: "warning",
        });
      });

  invoices
      .filter((inv) => inv.status === "Overdue")
      .forEach((inv) => {
        list.push({
          id: `overdue-${inv._id}`,
          title: `Overdue: ${inv.invoiceNumber}`,
          detail: `${inv.customer?.name || "Walk-in"} · ₹${(inv.grandTotal || 0).toLocaleString()}`,
          path: "/invoices",
          type: "danger",
        });
      });

    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    products
      .filter((p) => p.expiryDate)
      .forEach((p) => {
        const exp = new Date(p.expiryDate).getTime();
        if (exp <= now) {
          list.push({
            id: `expired-${p._id}`,
            title: `Expired: ${p.name}`,
            detail: `Exp: ${new Date(p.expiryDate).toLocaleDateString()}`,
            path: "/products",
            type: "danger",
          });
        } else if (exp - now <= thirtyDaysMs) {
          const daysLeft = Math.ceil((exp - now) / (24 * 60 * 60 * 1000));
          list.push({
            id: `expiring-${p._id}`,
            title: `Expiring soon: ${p.name}`,
            detail: `${daysLeft}d left (${new Date(p.expiryDate).toLocaleDateString()})`,
            path: "/products",
            type: "warning",
          });
        }
      });

    return list;
  }, [products, invoices, now]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readIds.includes(n.id)).length,
    [notifications, readIds]
  );

  const markAllRead = () => {
    const allIds = notifications.map((n) => n.id);
    setReadIds(allIds);
    localStorage.setItem("readNotifications", JSON.stringify(allIds));
  };

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const results = [];

    invoices
      .filter(
        (inv) =>
          inv.invoiceNumber?.toLowerCase().includes(q) ||
          inv.customer?.name?.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach((inv) =>
        results.push({
          id: `inv-${inv._id}`,
          label: inv.invoiceNumber,
          sub: `${inv.customer?.name || "Walk-in"} · ₹${(inv.grandTotal || 0).toLocaleString()}`,
          path: "/invoices",
          kind: "Invoice",
          icon: Receipt,
        })
      );

    customers
      .filter(
        (c) =>
          c.name?.toLowerCase().includes(q) ||
          c.phone?.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach((c) =>
        results.push({
          id: `cust-${c._id}`,
          label: c.name,
          sub: c.phone,
          path: "/customers",
          kind: "Customer",
          icon: Users,
        })
      );

    products
      .filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.barcode?.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach((p) =>
        results.push({
          id: `prod-${p._id}`,
          label: p.name,
          sub: `₹${p.price} · Stock: ${p.stock}`,
          path: "/products",
          kind: "Product",
          icon: Package,
        })
      );

    return results;
  }, [query, invoices, customers, products]);

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 md:px-6 md:pt-3.5 shrink-0">
      <div className="max-w-[1440px] mx-auto rounded-2xl bg-[#111115]/90 backdrop-blur-xl border border-white/[0.08] px-3.5 md:px-5 h-14 flex items-center justify-between gap-3 shadow-[0_8px_30px_rgba(0,0,0,0.45)]">
        {/* LEFT - BRAND */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-zinc-300 hover:text-white"
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X size={17} /> : <Menu size={17} />}
          </button>
          <Link to="/dashboard" className="flex items-center gap-2.5">
            <BrandLogo size={28} />
            <span className="text-sm font-extrabold tracking-tight text-white">
              Soft<span className="text-amber-400">Genz</span>
            </span>
          </Link>
        </div>

        {/* CENTER - SEGMENTED PILL NAV (DESKTOP) */}
        <nav className="hidden lg:flex items-center gap-1 bg-[#09090b] border border-white/[0.07] rounded-full p-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs transition-all ${
                  active
                    ? "bg-amber-400 text-zinc-950 font-bold shadow-sm"
                    : "text-zinc-400 hover:text-white hover:bg-white/[0.05] font-medium"
                }`}
              >
                <Icon size={14} strokeWidth={active ? 2.3 : 1.8} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* RIGHT - SEARCH, ALERTS, PROFILE */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Search Trigger / Popover */}
          <div ref={searchRef} className="relative">
            <button
              onClick={() => setSearchOpen((s) => !s)}
              className={`p-2 rounded-xl border transition-all ${
                searchOpen
                  ? "bg-white/10 border-amber-400/40 text-amber-400"
                  : "bg-[#09090b] border-white/[0.08] text-zinc-400 hover:text-white"
              }`}
              title="Quick Search"
            >
              <Search size={15} />
            </button>

            {searchOpen && (
              <div className="absolute right-0 mt-2.5 w-80 rounded-2xl overflow-hidden border border-white/10 bg-[#121216] shadow-2xl z-50 p-2.5 space-y-2">
                <div className="flex items-center gap-2 bg-[#09090b] border border-white/10 rounded-xl px-3 py-2">
                  <Search size={14} className="text-zinc-500 shrink-0" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search invoices, customers, products..."
                    className="bg-transparent border-none outline-none w-full text-xs text-white placeholder-zinc-500"
                    autoFocus
                  />
                </div>

                {query.trim() && (
                  <div className="max-h-72 overflow-y-auto space-y-1">
                    {searchResults.length > 0 ? (
                      searchResults.map((item) => {
                        const IconComp = item.icon;
                        return (
                          <button
                            key={item.id}
                            onClick={() => {
                              setSearchOpen(false);
                              setQuery("");
                              navigate(item.path);
                            }}
                            className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/[0.05] text-left transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="p-1.5 rounded-lg bg-amber-400/10 text-amber-400 shrink-0">
                                <IconComp size={13} />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-zinc-100 truncate">
                                  {item.label}
                                </p>
                                <p className="text-[11px] text-zinc-400 truncate">{item.sub}</p>
                              </div>
                            </div>
                            <span className="text-[10px] font-bold uppercase text-zinc-500 shrink-0">
                              {item.kind}
                            </span>
                          </button>
                        );
                      })
                    ) : (
                      <div className="py-3 text-center text-xs text-zinc-500">
                        No matches for &ldquo;{query}&rdquo;
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => setNotifOpen((n) => !n)}
              className={`relative rounded-xl p-2 border transition-all ${
                notifOpen
                  ? "bg-white/10 border-white/15 text-white"
                  : "bg-[#09090b] border-white/[0.08] text-zinc-400 hover:text-white"
              }`}
              title="Alerts"
            >
              <Bell size={15} />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-amber-400" />
              )}
            </button>

            {notifOpen && (
              <div
                onMouseLeave={() => setNotifOpen(false)}
                className="absolute right-0 mt-2.5 w-80 rounded-2xl overflow-hidden border border-white/10 bg-[#121216] shadow-2xl z-50"
              >
                <div className="px-4 py-3 border-b border-white/[0.07] flex justify-between items-center">
                  <p className="text-xs font-bold text-white uppercase tracking-wider">
                    Alerts {unreadCount > 0 ? `(${unreadCount})` : ""}
                  </p>
                  {notifications.length > 0 && (
                    <button
                      onClick={markAllRead}
                      className="text-xs font-semibold text-amber-400 hover:text-amber-300"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                {notifications.length > 0 ? (
                  <div className="p-1.5 max-h-72 overflow-y-auto space-y-0.5">
                    {notifications.map((n) => {
                      const isRead = readIds.includes(n.id);
                      return (
                        <button
                          key={n.id}
                          onClick={() => {
                            setNotifOpen(false);
                            navigate(n.path);
                          }}
                          className={`w-full flex items-start gap-2.5 px-3 py-2 rounded-xl text-left transition-colors hover:bg-white/[0.05] ${
                            isRead ? "opacity-50" : ""
                          }`}
                        >
                          <div
                            className={`p-1.5 rounded-lg mt-0.5 shrink-0 ${
                              n.type === "danger"
                                ? "bg-red-500/15 text-red-400"
                                : "bg-amber-400/15 text-amber-400"
                            }`}
                          >
                            <AlertTriangle size={13} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-zinc-100 truncate">
                              {n.title}
                            </p>
                            <p className="text-[11px] text-zinc-400 truncate">{n.detail}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-5 text-center space-y-1">
                    <p className="text-xs font-semibold text-zinc-300">All caught up</p>
                    <p className="text-[11px] text-zinc-500">No low-stock or overdue alerts.</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* USER PROFILE */}
          <div className="relative">
            <button
              onClick={() => setOpen((o) => !o)}
              className={`flex items-center gap-2 rounded-full pl-1.5 pr-2.5 py-1 border transition-all ${
                open
                  ? "bg-white/10 border-white/15"
                  : "bg-[#09090b] border-white/[0.08] hover:border-white/15"
              }`}
            >
              <div className="h-6 w-6 rounded-full bg-amber-400 text-zinc-950 flex items-center justify-center text-[11px] font-extrabold">
                {(user?.name || "A")[0].toUpperCase()}
              </div>

              <span className="hidden sm:inline text-xs font-semibold text-zinc-200">
                {user?.name || "Admin"}
              </span>

              <ChevronDown
                size={13}
                className={`text-zinc-500 transition-transform duration-150 ${
                  open ? "rotate-180 text-white" : ""
                }`}
              />
            </button>

            {open && (
              <div
                onMouseLeave={() => setOpen(false)}
                className="absolute right-0 mt-2.5 w-52 rounded-2xl overflow-hidden border border-white/10 bg-[#121216] shadow-2xl z-50"
              >
                <div className="px-4 py-3 border-b border-white/[0.07]">
                  <p className="text-xs font-bold text-white">{user?.name || "Admin User"}</p>
                  <p className="text-[11px] text-zinc-400 mt-0.5 truncate">
                    {user?.email || "admin@softgenz.app"}
                  </p>
                </div>

                <div className="p-1.5 space-y-0.5">
                  <Link
                    to="/settings"
                    onClick={() => setOpen(false)}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-white/[0.06] hover:text-white rounded-xl transition-colors"
                  >
                    <User size={14} /> Settings &amp; Staff
                  </Link>

                  <button
                    onClick={logout}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-500/10 rounded-xl transition-colors"
                  >
                    <LogOut size={14} /> Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MOBILE NAV DROPDOWN */}
      {mobileMenuOpen && (
        <div className="lg:hidden mt-2 rounded-2xl bg-[#111115] border border-white/[0.08] p-2 grid grid-cols-2 sm:grid-cols-4 gap-1.5 shadow-2xl">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs transition-all ${
                  active
                    ? "bg-amber-400 text-zinc-950 font-bold"
                    : "bg-[#09090b] text-zinc-300 hover:text-white font-medium border border-white/[0.06]"
                }`}
              >
                <Icon size={14} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}
