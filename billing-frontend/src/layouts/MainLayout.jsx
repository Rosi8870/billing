import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

const titles = {
  "/dashboard": "Dashboard",
  "/products": "Products",
  "/customers": "Customers",
  "/invoice/create": "Create Invoice",
  "/invoices": "Invoices",
  "/reports": "Reports",
  "/settings": "Settings",
};

export default function MainLayout() {
  const location = useLocation();
  const title = titles[location.pathname] || "Billing";

  return (
    <div className="flex h-screen overflow-hidden bg-[#030712] relative">
      {/* Background Orbs for Global Glow */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-blue-900/20 blur-[100px] pointer-events-none mix-blend-screen animate-pulse-glow" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-purple-900/20 blur-[100px] pointer-events-none mix-blend-screen animate-pulse-glow" style={{ animationDelay: '2s' }} />

      <Sidebar />
      <main className="flex-1 flex flex-col relative z-10 overflow-hidden">
        <Topbar title={title} />
        <div className="flex-1 overflow-y-auto p-4 md:p-8 text-white custom-scroll">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
