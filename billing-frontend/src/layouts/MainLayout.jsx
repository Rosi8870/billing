import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { AlertTriangle, MessageCircle } from "lucide-react";
import api from "../api/axios";
import Topbar from "../components/Topbar";
import Screensaver from "../components/Screensaver";

const isDesktop = import.meta.env.VITE_APP_MODE === "desktop";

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
  const [expiryAlert, setExpiryAlert] = useState(null);

  useEffect(() => {
    if (!isDesktop) return;
    api
      .get("/license/status")
      .then((res) => {
        const lic = res.data?.license;
        if (lic && typeof lic.daysRemaining === "number" && lic.daysRemaining <= 7) {
          setExpiryAlert({
            plan: lic.plan,
            daysRemaining: lic.daysRemaining,
            expiresAt: lic.expiresAt,
          });
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-[#09090b] text-zinc-100">
      <Topbar title={title} />
      {expiryAlert && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle size={15} className="text-amber-400 shrink-0" />
            <span>
              {expiryAlert.daysRemaining <= 0
                ? `Your SoftGenz (${expiryAlert.plan}) license has expired.`
                : `Your SoftGenz (${expiryAlert.plan}) license expires in ${expiryAlert.daysRemaining} day${
                    expiryAlert.daysRemaining === 1 ? "" : "s"
                  } (${new Date(expiryAlert.expiresAt).toLocaleDateString()}).`}{" "}
              Call or WhatsApp <strong className="text-white">7358847752</strong> to renew.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href="https://wa.me/917358847752?text=Hi%20SoftGenz,%20I%20want%20to%20renew%20my%20desktop%20license%20key."
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold"
            >
              <MessageCircle size={12} /> WhatsApp
            </a>
            <Link
              to="/settings"
              className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold"
            >
              Renew Key
            </Link>
          </div>
        </div>
      )}
      <Screensaver />
      <main className="flex-1 overflow-y-auto px-4 py-4 md:px-6 md:py-5">
        <div className="max-w-[1440px] mx-auto h-full">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
