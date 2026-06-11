import { useContext, useState } from "react";
import { Link } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import {
  ChevronDown,
  LogOut,
  User,
  Bell,
  Search
} from "lucide-react";

export default function Topbar({ title = "Dashboard", subtitle }) {
  const { logout } = useContext(AuthContext);
  const [open, setOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 p-4 md:px-8 md:pt-6 pb-2">
      <div className="relative">
        {/* Subtle glow behind topbar */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-blue-500/5 rounded-2xl blur-xl pointer-events-none" />
        
        <div
          className="
            relative rounded-2xl
            border border-white/5
            bg-white/5
            backdrop-blur-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)]
            transition-all duration-300
          "
        >
          <div className="flex items-center justify-between px-6 py-4">

            {/* LEFT — PAGE IDENTITY */}
            <div className="flex flex-col">
              <h2 className="text-xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-300 tracking-tight">
                {title}
              </h2>
              <p className="text-xs font-medium text-blue-400/80 tracking-wide uppercase mt-0.5">
                {subtitle || "Overview & actions"}
              </p>
            </div>

            {/* RIGHT — ACTIONS */}
            <div className="flex items-center gap-4">
              
              {/* Search (visual only) */}
              <div className="hidden lg:flex items-center gap-2 bg-black/20 border border-white/5 rounded-xl px-4 py-2 text-sm text-gray-400 w-64 focus-within:border-blue-500/50 focus-within:bg-black/40 transition-all">
                <Search size={16} />
                <input 
                  type="text" 
                  placeholder="Quick search..." 
                  className="bg-transparent border-none outline-none w-full text-white placeholder-gray-500"
                />
              </div>

              {/* Notifications */}
              <div className="relative">
                <button
                  onClick={() => setNotifOpen(n => !n)}
                  className={`
                    relative rounded-xl p-2.5
                    border transition-all duration-300 hover:scale-105 group
                    ${notifOpen ? 'bg-white/10 border-white/10' : 'bg-black/20 border-white/5 hover:bg-white/10'}
                  `}
                  title="Notifications"
                >
                  <Bell size={18} className={`transition-colors ${notifOpen ? 'text-white' : 'text-gray-400 group-hover:text-white'}`} />
                  <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)] animate-pulse" />
                </button>

                {notifOpen && (
                  <div
                    onMouseLeave={() => setNotifOpen(false)}
                    className="
                      absolute right-0 mt-3 w-72
                      rounded-2xl overflow-hidden
                      border border-white/10
                      bg-[#030712]/95 backdrop-blur-3xl
                      shadow-[0_20px_40px_rgb(0,0,0,0.4)]
                      animate-in fade-in slide-in-from-top-2 duration-200
                      z-50
                    "
                  >
                    <div className="px-5 py-4 border-b border-white/5 bg-gradient-to-br from-blue-500/5 to-purple-500/5 flex justify-between items-center">
                      <p className="text-sm font-bold text-white">Notifications</p>
                      <button className="text-xs text-blue-400 hover:text-blue-300">Mark all read</button>
                    </div>
                    <div className="p-5 text-center flex flex-col items-center justify-center space-y-2">
                      <div className="h-10 w-10 rounded-full bg-white/5 flex items-center justify-center">
                        <Bell size={18} className="text-gray-500" />
                      </div>
                      <p className="text-sm font-medium text-gray-400">You're all caught up!</p>
                      <p className="text-xs text-gray-500">No new notifications right now.</p>
                    </div>
                  </div>
                )}
              </div>

              {/* USER PROFILE */}
              <div className="relative">
                <button
                  onClick={() => setOpen(o => !o)}
                  className={`
                    flex items-center gap-3
                    rounded-xl px-3 py-2
                    border transition-all duration-300
                    ${open ? 'bg-white/10 border-white/10' : 'bg-black/20 border-white/5 hover:bg-white/10 hover:border-white/10'}
                  `}
                >
                  {/* Avatar */}
                  <div
                    className="
                      h-9 w-9 rounded-xl
                      bg-gradient-to-br from-blue-600 to-purple-600
                      flex items-center justify-center
                      text-sm font-bold text-white
                      shadow-[0_0_15px_rgba(59,130,246,0.4)]
                    "
                  >
                    A
                  </div>

                  {/* Name */}
                  <div className="hidden md:flex flex-col text-left">
                    <span className="text-sm font-bold text-white tracking-wide">
                      Admin
                    </span>
                    <span className="text-[10px] font-medium text-gray-400 uppercase tracking-wider">
                      Administrator
                    </span>
                  </div>

                  <ChevronDown
                    size={16}
                    className={`text-gray-400 transition-transform duration-300 ${
                      open ? "rotate-180 text-white" : ""
                    }`}
                  />
                </button>

                {/* DROPDOWN */}
                {open && (
                  <div
                    onMouseLeave={() => setOpen(false)}
                    className="
                      absolute right-0 mt-3 w-56
                      rounded-2xl overflow-hidden
                      border border-white/10
                      bg-[#030712]/95 backdrop-blur-3xl
                      shadow-[0_20px_40px_rgb(0,0,0,0.4)]
                      animate-in fade-in slide-in-from-top-2 duration-200
                    "
                  >
                    <div className="px-5 py-4 border-b border-white/5 bg-gradient-to-br from-blue-500/5 to-purple-500/5">
                      <p className="text-sm font-bold text-white">
                        Admin User
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        admin@billpro.app
                      </p>
                    </div>

                    <div className="p-2 space-y-1">
                      <Link
                        to="/settings"
                        onClick={() => setOpen(false)}
                        className="
                          w-full flex items-center gap-3
                          px-3 py-2.5 text-sm font-medium text-gray-300
                          hover:bg-white/5 hover:text-white rounded-xl transition-all
                        "
                      >
                        <User size={16} /> Profile Settings
                      </Link>

                      <button
                        onClick={logout}
                        className="
                          w-full flex items-center gap-3
                          px-3 py-2.5 text-sm font-medium text-red-400
                          hover:bg-red-500/10 hover:text-red-300 rounded-xl transition-all
                        "
                      >
                        <LogOut size={16} /> Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
