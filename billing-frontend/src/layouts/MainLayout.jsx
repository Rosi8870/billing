import { Outlet, useLocation } from "react-router-dom";
import Topbar from "../components/Topbar";
import Screensaver from "../components/Screensaver";

const titles = {
  "/dashboard": "Dashboard",
  "/products": "Products",
  "/customers": "Customers",
  "/invoice/create": "POS Terminal",
  "/invoices": "Invoices",
  "/reports": "Analytics",
  "/settings": "Settings",
};

export default function MainLayout() {
  const location = useLocation();
  const title = titles[location.pathname] || "Billing";

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-[#09090b] text-zinc-100">
      <Topbar title={title} />
      <Screensaver />
      <main className="flex-1 overflow-y-auto px-4 py-4 md:px-6 md:py-5">
        <div className="max-w-[1440px] mx-auto h-full">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
