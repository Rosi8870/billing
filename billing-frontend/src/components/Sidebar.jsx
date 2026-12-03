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
  PanelLeftClose,
  PanelLeftOpen,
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
        className={`relative group flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] transition-all duration-150
          ${
            active
              ? "bg-white/[0.08] text-white font-semibold"
              : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100 font-medium"
          }`}
      >
        {active && (
          <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-amber-400" />
        )}

        <Icon
          size={17}
          strokeWidth={active ? 2.2 : 1.75}
          className={`shrink-0 transition-colors ${
            active ? "text-amber-400" : "text-zinc-500 group-hover:text-zinc-300"
          }`}
        />

        {!collapsed && <span className="truncate">{item.name}</span>}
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
      <div className="flex flex-col h-full bg-[#0c0c0f] border-r border-white/[0.06] text-zinc-100">
        {/* BRAND + INLINE TOGGLE */}
        <div className="px-4 h-16 border-b border-white/[0.06] flex items-center justify-between shrink-0">
          {!isCollapsed ? (
            <div className="flex items-center gap-2.5 min-w-0">
              <BrandLogo size={30} />
              <span className="text-[15px] font-extrabold tracking-tight text-white truncate">
                Ledger<span className="text-amber-400">Flow</span>
              </span>
            </div>
          ) : (
            <div className="flex justify-center w-full">
              <BrandLogo size={30} />
            </div>
          )}

          {isMobile ? (
            <button
              onClick={() => setMobileOpen(false)}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5"
            >
              <X size={17} />
            </button>
          ) : (
            !isCollapsed && (
              <button
                onClick={() => setCollapsed(true)}
                className="p-1.5 rounded-lg text-zinc-500 hover:text-white hover:bg-white/[0.06] transition-colors"
                title="Collapse sidebar"
              >
                <PanelLeftClose size={16} />
              </button>
            )
          )}
        </div>

        {isCollapsed && !isMobile && (
          <div className="px-3 pt-3 flex justify-center">
            <button
              onClick={() => setCollapsed(false)}
              className="p-1.5 rounded-lg text-zinc-500 hover:text-white hover:bg-white/[0.06] transition-colors"
              title="Expand sidebar"
            >
              <PanelLeftOpen size={16} />
            </button>
          </div>
        )}

        {/* MENU */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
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
        <div className="p-3 border-t border-white/[0.06]">
          <button
            onClick={logout}
            className={`flex items-center gap-3 w-full text-zinc-400 hover:text-red-400 hover:bg-red-500/10 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
              isCollapsed ? "justify-center px-0" : ""
            }`}
          >
            <LogOut size={16} />
            {!isCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      <aside
        className={`hidden md:block h-screen shrink-0 transition-all duration-200 relative z-40 ${
          collapsed ? "w-[68px]" : "w-[224px]"
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] h-full z-10">
            {sidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
