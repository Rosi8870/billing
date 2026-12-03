import { Link, useLocation } from "react-router-dom";
import { useRef, useState, useContext } from "react";
import { AuthContext } from "../context/authContextObject";
import {
  LayoutDashboard,
  Package,
  Users,
  ScanBarcode,
  Receipt,
  BarChart3,
  Settings as SettingsIcon,
  ChevronLeft,
  ChevronRight,
  LogOut,
  X,
} from "lucide-react";
import SidebarTooltip from "../components/ui/SidebarTooltip";
import BrandLogo from "./BrandLogo";

const menu = [
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "POS Terminal", path: "/invoice/create", icon: ScanBarcode },
  { name: "Invoices", path: "/invoices", icon: Receipt },
  { name: "Products", path: "/products", icon: Package },
  { name: "Customers", path: "/customers", icon: Users },
  { name: "Analytics", path: "/reports", icon: BarChart3 },
  { name: "Settings", path: "/settings", icon: SettingsIcon },
];

function SidebarItem({ item, active, collapsed, hovered, setHovered, onNavigate }) {
  const Icon = item.icon;
  const ref = useRef(null);

  return (
    <div className="relative">
      <Link
        ref={ref}
        to={item.path}
        onClick={onNavigate}
        onMouseEnter={() => collapsed && setHovered(item.name)}
        onMouseLeave={() => setHovered(null)}
        className={`relative group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200
          ${
            active
              ? "bg-amber-400/10 text-amber-400 font-semibold border border-amber-400/20"
              : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100 font-medium border border-transparent"
          }`}
      >
        <div
          className={`flex items-center justify-center rounded-lg p-1.5 transition-colors
            ${active ? "text-amber-400" : "text-zinc-500 group-hover:text-zinc-200"}`}
        >
          <Icon size={18} strokeWidth={active ? 2.25 : 1.85} />
        </div>

        {!collapsed && (
          <span className="whitespace-nowrap text-sm tracking-tight">{item.name}</span>
        )}
      </Link>

      {collapsed && (
        <SidebarTooltip targetRef={ref} text={item.name} show={hovered === item.name} />
      )}
    </div>
  );
}

export default function Sidebar({ mobileOpen = false, setMobileOpen = () => {} }) {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [hovered, setHovered] = useState(null);
  const { logout } = useContext(AuthContext);

  const sidebarContent = (isMobile = false) => {
    const isCollapsed = isMobile ? false : collapsed;
    return (
      <div className="flex flex-col h-full bg-[#0e0e12] border-r border-white/[0.08] text-zinc-100">
        {/* BRAND */}
        <div className="relative px-5 py-5 border-b border-white/[0.07] flex items-center justify-between h-20">
          {!isCollapsed ? (
            <div className="flex items-center gap-3">
              <BrandLogo size={36} />
              <div>
                <h1 className="text-lg font-extrabold tracking-tight text-white">
                  Ledger<span className="text-amber-400">Flow</span>
                </h1>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
                  POS Suite
                </p>
              </div>
            </div>
          ) : (
            <div className="flex justify-center w-full">
              <BrandLogo size={34} />
            </div>
          )}

          {isMobile ? (
            <button
              onClick={() => setMobileOpen(false)}
              className="p-1.5 rounded-lg bg-white/5 text-zinc-400 hover:text-white"
            >
              <X size={18} />
            </button>
          ) : (
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="hidden md:flex absolute -right-3.5 top-7 rounded-full bg-[#18181b] border border-white/10 p-1.5 hover:border-amber-400/50 transition-all shadow-lg z-50 text-zinc-400 hover:text-white"
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
            </button>
          )}
        </div>

        {/* MENU */}
        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {!isCollapsed && (
            <div className="text-[10px] font-bold text-zinc-500 tracking-widest mb-3 px-3 uppercase">
              Navigation
            </div>
          )}

          {menu.map((item) => (
            <SidebarItem
              key={item.name}
              item={item}
              active={location.pathname === item.path}
              collapsed={isCollapsed}
              hovered={hovered}
              setHovered={setHovered}
              onNavigate={() => isMobile && setMobileOpen(false)}
            />
          ))}
        </nav>

        {/* FOOTER */}
        <div className="p-3 border-t border-white/[0.07]">
          <button
            onClick={logout}
            className={`flex items-center justify-center gap-3 w-full text-zinc-400 hover:text-red-400 hover:bg-red-500/10 p-2.5 rounded-xl transition-all duration-200 ${
              isCollapsed ? "px-0" : "px-3"
            }`}
          >
            <LogOut size={18} />
            {!isCollapsed && <span className="font-semibold text-sm">Sign Out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:block h-screen shrink-0 transition-all duration-300 ease-in-out relative z-40 ${
          collapsed ? "w-[78px]" : "w-[252px]"
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">
            {sidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
