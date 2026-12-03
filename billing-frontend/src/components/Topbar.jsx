import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/authContextObject";
import api from "../api/axios";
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
} from "lucide-react";

export default function Topbar({ title = "Dashboard", subtitle, onMenuClick }) {
  const { logout, user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef(null);

  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [invoices, setInvoices] = useState([]);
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
      .filter((p) => Number(p.stock) <= 10)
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

    return list;
  }, [products, invoices]);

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
    <header className="sticky top-0 z-30 bg-[#09090b]/85 backdrop-blur-xl border-b border-white/[0.07] px-4 md:px-8 h-20 flex items-center justify-between shrink-0">
      {/* LEFT — MOBILE MENU + PAGE IDENTITY */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="md:hidden p-2 rounded-xl bg-white/[0.04] border border-white/10 text-zinc-300 hover:text-white"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
        <div className="flex flex-col">
          <h2 className="text-lg md:text-xl font-bold text-white tracking-tight">
            {title}
          </h2>
          <p className="text-xs text-zinc-500 hidden sm:block">
            {subtitle || "Real-time POS, inventory & tax billing"}
          </p>
        </div>
      </div>

      {/* RIGHT — ACTIONS */}
      <div className="flex items-center gap-2.5 md:gap-3">
        {/* Quick Search */}
        <div ref={searchRef} className="relative hidden lg:block">
          <div className="flex items-center gap-2 bg-[#121216] border border-white/10 rounded-xl px-3.5 py-2 text-sm text-zinc-400 w-64 focus-within:border-amber-400/60 transition-all">
            <Search size={15} className="text-zinc-500" />
            <input
              type="text"
              value={query}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search invoices, products..."
              className="bg-transparent border-none outline-none w-full text-zinc-100 placeholder-zinc-500 text-sm"
            />
          </div>

          {searchOpen && query.trim() && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl overflow-hidden border border-white/10 bg-[#121216] shadow-2xl z-50">
              {searchResults.length > 0 ? (
                <div className="p-2 space-y-1 max-h-80 overflow-y-auto">
                  {searchResults.map((item) => {
                    const IconComp = item.icon;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setSearchOpen(false);
                          setQuery("");
                          navigate(item.path);
                        }}
                        className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-white/[0.05] text-left transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="p-2 rounded-lg bg-amber-400/10 text-amber-400 shrink-0">
                            <IconComp size={15} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-zinc-100 truncate">
                              {item.label}
                            </p>
                            <p className="text-xs text-zinc-400 truncate">{item.sub}</p>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 shrink-0">
                          {item.kind}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 text-center text-sm text-zinc-400">
                  No matches for &ldquo;{query}&rdquo;
                </div>
              )}
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setNotifOpen((n) => !n)}
            className={`relative rounded-xl p-2.5 border transition-all ${
              notifOpen
                ? "bg-white/10 border-white/20 text-white"
                : "bg-[#121216] border-white/10 text-zinc-400 hover:text-white hover:border-white/20"
            }`}
            title="Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-amber-400 ring-2 ring-[#121216]" />
            )}
          </button>

          {notifOpen && (
            <div
              onMouseLeave={() => setNotifOpen(false)}
              className="absolute right-0 mt-2.5 w-80 rounded-2xl overflow-hidden border border-white/10 bg-[#121216] shadow-2xl z-50"
            >
              <div className="px-4 py-3.5 border-b border-white/[0.07] bg-white/[0.02] flex justify-between items-center">
                <p className="text-sm font-bold text-white">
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
                <div className="p-2 max-h-72 overflow-y-auto space-y-1">
                  {notifications.map((n) => {
                    const isRead = readIds.includes(n.id);
                    return (
                      <button
                        key={n.id}
                        onClick={() => {
                          setNotifOpen(false);
                          navigate(n.path);
                        }}
                        className={`w-full flex items-start gap-3 px-3 py-2.5 rounded-xl text-left transition-colors hover:bg-white/[0.05] ${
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
                          <AlertTriangle size={14} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-zinc-100 truncate">
                            {n.title}
                          </p>
                          <p className="text-xs text-zinc-400 truncate">{n.detail}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-5 text-center flex flex-col items-center justify-center space-y-1.5">
                  <div className="h-9 w-9 rounded-full bg-white/5 flex items-center justify-center">
                    <Bell size={16} className="text-zinc-500" />
                  </div>
                  <p className="text-sm font-semibold text-zinc-300">All caught up</p>
                  <p className="text-xs text-zinc-500">No low-stock or overdue alerts.</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* USER PROFILE */}
        <div className="relative">
          <button
            onClick={() => setOpen((o) => !o)}
            className={`flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 border transition-all ${
              open
                ? "bg-white/10 border-white/20"
                : "bg-[#121216] border-white/10 hover:border-white/20"
            }`}
          >
            <div className="h-8 w-8 rounded-lg bg-amber-400 text-zinc-950 flex items-center justify-center text-xs font-extrabold">
              {(user?.name || "A")[0].toUpperCase()}
            </div>

            <div className="hidden md:flex flex-col text-left">
              <span className="text-sm font-bold text-white leading-tight">
                {user?.name || "Admin"}
              </span>
              <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">
                {user?.role || "Administrator"}
              </span>
            </div>

            <ChevronDown
              size={15}
              className={`text-zinc-400 transition-transform duration-200 ${
                open ? "rotate-180 text-white" : ""
              }`}
            />
          </button>

          {open && (
            <div
              onMouseLeave={() => setOpen(false)}
              className="absolute right-0 mt-2.5 w-56 rounded-2xl overflow-hidden border border-white/10 bg-[#121216] shadow-2xl z-50"
            >
              <div className="px-4 py-3.5 border-b border-white/[0.07] bg-white/[0.02]">
                <p className="text-sm font-bold text-white">{user?.name || "Admin User"}</p>
                <p className="text-xs text-zinc-400 mt-0.5 truncate">
                  {user?.email || "admin@ledgerflow.app"}
                </p>
              </div>

              <div className="p-1.5 space-y-0.5">
                <Link
                  to="/settings"
                  onClick={() => setOpen(false)}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-zinc-300 hover:bg-white/[0.06] hover:text-white rounded-xl transition-colors"
                >
                  <User size={15} /> Business Settings
                </Link>

                <button
                  onClick={logout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-red-400 hover:bg-red-500/10 rounded-xl transition-colors"
                >
                  <LogOut size={15} /> Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
