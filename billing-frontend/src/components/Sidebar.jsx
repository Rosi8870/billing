import { Link, useLocation } from "react-router-dom";
import { useRef, useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import {
  LayoutDashboard,
  Package,
  Users,
  FilePlus,
  Receipt,
  BarChart3,
  Settings as SettingsIcon,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Zap
} from "lucide-react";
import SidebarTooltip from "../components/ui/SidebarTooltip";

const menu = [
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "Products", path: "/products", icon: Package },
  { name: "Customers", path: "/customers", icon: Users },
  { name: "Create Invoice", path: "/invoice/create", icon: FilePlus },
  { name: "Invoices", path: "/invoices", icon: Receipt },
  { name: "Reports", path: "/reports", icon: BarChart3 },
  { name: "Settings", path: "/settings", icon: SettingsIcon },
];

export default function Sidebar() {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [hovered, setHovered] = useState(null);
  const { logout } = useContext(AuthContext);

  return (
    <aside
      className={`
        h-screen shrink-0 transition-all duration-500 ease-in-out
        ${collapsed ? "w-[80px]" : "w-[280px]"}
        bg-[#030712]/80
        backdrop-blur-2xl border-r border-white/5
        text-white flex flex-col
        z-50 relative
      `}
    >
      {/* Subtle background glow for sidebar */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-32 bg-blue-500/10 rounded-full blur-[4rem]" />
      </div>

      {/* BRAND */}
      <div className="relative px-6 py-6 border-b border-white/5 flex items-center h-20">
        {!collapsed ? (
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 shadow-[0_0_15px_rgba(59,130,246,0.5)]">
              <Zap size={18} className="text-white" fill="currentColor" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight">
                BILL<span className="text-blue-500">PRO</span>
              </h1>
            </div>
          </div>
        ) : (
          <div className="flex justify-center w-full">
            <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 shadow-[0_0_15px_rgba(59,130,246,0.5)]">
              <Zap size={18} className="text-white" fill="currentColor" />
            </div>
          </div>
        )}

        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3.5 top-7 rounded-full bg-gray-900
          border border-white/10 p-1.5 hover:bg-white/10 hover:scale-110 transition-all shadow-xl z-50 text-gray-400 hover:text-white"
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </div>

      {/* MENU */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto no-scrollbar relative z-10">
        <div className="text-xs font-semibold text-gray-500 tracking-wider mb-4 px-2 uppercase">
          {!collapsed && "Main Menu"}
        </div>
        
        {menu.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.path;
          const ref = useRef(null);

          return (
            <div key={item.name} className="relative">
              <Link
                ref={ref}
                to={item.path}
                onMouseEnter={() => collapsed && setHovered(item.name)}
                onMouseLeave={() => setHovered(null)}
                className={`relative group flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-300
                  ${
                    active
                      ? "bg-gradient-to-r from-blue-500/10 to-purple-500/10 text-white shadow-inner"
                      : "text-gray-400 hover:bg-white/5 hover:text-white"
                  }`}
              >
                {active && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2
                  h-8 w-1 rounded-r-full bg-gradient-to-b from-blue-500 to-purple-500 shadow-[0_0_10px_rgba(59,130,246,0.8)]" />
                )}

                <div
                  className={`flex items-center justify-center rounded-lg p-2 transition-colors
                    ${
                      active
                        ? "text-blue-400"
                        : "text-gray-500 group-hover:text-gray-300"
                    }`}
                >
                  <Icon size={20} strokeWidth={active ? 2.5 : 2} />
                </div>

                {!collapsed && (
                  <span className={`font-medium whitespace-nowrap tracking-wide text-sm ${active ? 'font-semibold' : ''}`}>
                    {item.name}
                  </span>
                )}
              </Link>

              {/* PORTAL TOOLTIP */}
              {collapsed && (
                <SidebarTooltip
                  targetRef={ref}
                  text={item.name}
                  show={hovered === item.name}
                />
              )}
            </div>
          );
        })}
      </nav>

      {/* FOOTER */}
      <div className="p-4 border-t border-white/5 relative z-10">
        <button
          onClick={logout}
          className={`flex items-center justify-center gap-3 w-full text-gray-400 hover:text-red-400 hover:bg-red-500/10 p-3 rounded-xl transition-all duration-300 group
            ${collapsed ? 'px-0' : 'px-4'}`}
        >
          <LogOut size={20} className="group-hover:scale-110 transition-transform" />
          {!collapsed && <span className="font-semibold text-sm">Sign Out</span>}
        </button>
      </div>
    </aside>
  );
}
