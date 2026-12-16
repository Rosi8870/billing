import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  Cpu,
  Database,
  FileSpreadsheet,
  FileText,
  Layers,
  Mail,
  MessageCircle,
  Monitor,
  Package,
  Phone,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  X,
} from "lucide-react";
import BrandLogo from "../components/BrandLogo";

const CONTACT_PHONE = "7358847752";
const CONTACT_EMAIL = "softgenzservices@gmail.com";
const getWhatsAppUrl = (planName = "SoftGenz Desktop") =>
  `https://wa.me/91${CONTACT_PHONE}?text=${encodeURIComponent(
    `Hi SoftGenz, I want to get the ${planName} license and setup for my shop.`
  )}`;

const PRICING_PLANS = [
  {
    id: "30D",
    name: "30-Day Trial",
    badge: "Starter",
    inr: "₹500",
    usd: "$9",
    duration: "30 days full access",
    desc: "Test SoftGenz live on your shop counter with full features.",
    features: [
      "All POS, GST, Inventory & .db Backup features",
      "Done-for-you setup on your Windows PC",
      "₹500 adjusted when upgrading within 30 days",
    ],
  },
  {
    id: "1Y",
    name: "1 Year",
    badge: "Most Popular",
    inr: "₹3,999",
    usd: "$79",
    duration: "Per year • 1 PC",
    desc: "Predictable annual plan with full support and updates included.",
    features: [
      "All features unlocked (CSV, GSTR, Live .db sync)",
      "1 full year WhatsApp & remote support",
      "All software & GST updates included",
    ],
  },
  {
    id: "LT",
    name: "Lifetime",
    badge: "One-Time Pay",
    featured: true,
    inr: "₹9,999",
    usd: "$199",
    duration: "Pay once • 1 PC forever",
    desc: "Own the license forever with optional yearly maintenance after Year 1.",
    features: [
      "Never expires - lifetime 1-PC license key",
      "1st year free support & updates included",
      "Optional ₹1,500/yr ($29/yr) AMC after Year 1",
    ],
  },
];

const SCREENSHOT_TABS = [
  {
    id: "pos",
    label: "POS & Quick Billing",
    img: "/screenshots/pos.png",
    caption: "Fast barcode scanning, keyboard shortcuts (F2-F10), GST math, and instant receipts.",
  },
  {
    id: "dashboard",
    label: "Dashboard & Analytics",
    img: "/screenshots/dashboard.png",
    caption: "Track daily sales, net profit margins, revenue trends, and low-stock or expiry alerts.",
  },
  {
    id: "inventory",
    label: "Inventory & Expiry",
    img: "/screenshots/inventory.png",
    caption: "Manage products, barcodes, GST rates, bulk CSV import, and expiry dates in one place.",
  },
];

const COMPARISON_ROWS = [
  { feature: "Works 100% offline without internet", softgenz: "Yes (Local SQLite)", cloud: "Requires Internet" },
  { feature: "Done-for-you installation & setup", softgenz: "Included", cloud: "Self-setup" },
  { feature: "Live folder auto-backup & .db restore", softgenz: "Yes (1-Click)", cloud: "Locked / Paid" },
  { feature: "Machine-locked store license security", softgenz: "Yes", cloud: "Shared logins" },
  { feature: "Bulk CSV import & GSTR tax CSV export", softgenz: "Built-in", cloud: "Higher tiers only" },
];

const INDUSTRIES = [
  { icon: ShoppingBag, title: "Supermarkets & Kirana", desc: "Fast barcode checkout, hold-bill queues, and low-stock alerts." },
  { icon: Sparkles, title: "Pharmacies & Medicals", desc: "30-day expiry warnings upfront before stock goes bad." },
  { icon: Cpu, title: "Electronics & Mobile", desc: "SKU tracking, GST breakdowns, and customer credit balances." },
  { icon: Store, title: "Cafes & Retail Shops", desc: "Hotkey billing (F2-F10) and Cash/UPI/Card register split." },
];

const FAQS = [
  {
    q: "Does the Windows .exe software work without internet?",
    a: "Yes. SoftGenz Desktop runs 100% offline using an embedded local SQLite database saved directly on your Windows PC.",
  },
  {
    q: "How do I get SoftGenz installed in my shop?",
    a: "Simply message us on WhatsApp (7358847752) or email softgenzservices@gmail.com. Our team handles installation and activates your license key.",
  },
  {
    q: "Can I use USB barcode scanners and thermal printers?",
    a: "Yes. USB barcode guns work out of the box with hotkey focus (F2), and you can print both thermal receipts and A4 PDF invoices.",
  },
  {
    q: "Can I try the software before buying?",
    a: "Yes! Click Open Web Demo and sign in with demo@softgenz.com / demo123 to test every feature live.",
  },
];

export default function Landing() {
  const [currency, setCurrency] = useState("INR");
  const [activeScreen, setActiveScreen] = useState("pos");
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 selection:bg-indigo-600 selection:text-white overflow-x-clip">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-xl border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="p-1 rounded-xl bg-slate-900">
              <BrandLogo size={28} />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-slate-900">
              Soft<span className="text-indigo-600">Genz</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#capabilities" className="hover:text-indigo-600 transition-colors">Features</a>
            <a href="#screenshots" className="hover:text-indigo-600 transition-colors">Preview</a>
            <a href="#comparison" className="hover:text-indigo-600 transition-colors">Why Offline</a>
            <a href="#pricing" className="hover:text-indigo-600 transition-colors">Pricing</a>
            <a href="#faq" className="hover:text-indigo-600 transition-colors">FAQ</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href={getWhatsAppUrl("SoftGenz")}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
            >
              <MessageCircle size={14} className="text-emerald-600" />
              {CONTACT_PHONE}
            </a>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs sm:text-sm transition-colors shadow-sm shadow-indigo-600/20"
            >
              Open Web Demo
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Split Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-indigo-50/70 via-white to-[#f8fafc]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-16 lg:py-22 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5 sm:space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] sm:text-xs font-bold">
                <Layers size={13} />
                Offline Windows Software + Live Web Demo
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.12]">
                Simple, Fast{" "}
                <span className="bg-gradient-to-r from-indigo-600 to-emerald-600 bg-clip-text text-transparent">
                  POS &amp; GST Billing
                </span>{" "}
                for Modern Shops
              </h1>

              <p className="text-slate-600 text-sm sm:text-lg leading-relaxed max-w-xl">
                Built for supermarkets, pharmacies, and retail counters. Scan barcodes in milliseconds,
                manage stock &amp; expiry dates, and run reliably offline on Windows with automatic folder backup.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <Link
                  to="/login"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm transition-all shadow-lg shadow-indigo-600/20"
                >
                  Try Live Web Demo
                  <ArrowRight size={16} />
                </Link>
                <a
                  href={getWhatsAppUrl("SoftGenz Installation")}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition-all shadow-lg shadow-emerald-600/15"
                >
                  <MessageCircle size={16} />
                  WhatsApp: {CONTACT_PHONE}
                </a>
              </div>

              <div className="grid grid-cols-3 gap-3 sm:gap-4 pt-4 border-t border-slate-200/80 max-w-lg">
                <div>
                  <div className="text-base sm:text-lg font-extrabold text-slate-900">&lt; 1 sec</div>
                  <div className="text-[11px] sm:text-xs text-slate-500">Barcode Checkout</div>
                </div>
                <div>
                  <div className="text-base sm:text-lg font-extrabold text-indigo-600">100%</div>
                  <div className="text-[11px] sm:text-xs text-slate-500">Offline SQLite</div>
                </div>
                <div>
                  <div className="text-base sm:text-lg font-extrabold text-emerald-600">GST Ready</div>
                  <div className="text-[11px] sm:text-xs text-slate-500">PDF &amp; Thermal</div>
                </div>
              </div>
            </div>

            {/* Right: Crisp Layered Visual */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl bg-slate-900 p-2.5 shadow-2xl shadow-slate-900/15 border border-slate-800">
                <div className="px-3 py-2 flex items-center justify-between text-[11px] text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                    <span className="ml-2 font-mono">SoftGenz Desktop POS</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-semibold">
                    Live Backup Active
                  </span>
                </div>
                <img
                  src="/screenshots/pos.png"
                  alt="SoftGenz POS Billing Screen"
                  className="rounded-xl w-full h-auto block border border-white/10"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Bento Capabilities Grid */}
        <section id="capabilities" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
          <div className="max-w-2xl mb-8 sm:mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Built for Speed &amp; Reliability
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 mt-2">
              Everything your billing counter needs
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
            <div className="md:col-span-3 rounded-2xl bg-white border border-slate-200 p-7 shadow-sm space-y-3">
              <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <QrCode size={22} />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Lightning Barcode POS &amp; Hotkeys</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Scan with any USB barcode gun or camera, hold multiple customer bills in queue, and
                complete invoices using keyboard shortcuts (F2, F4, F8, F9, F10).
              </p>
            </div>

            <div className="md:col-span-3 rounded-2xl bg-white border border-slate-200 p-7 shadow-sm space-y-3">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Database size={22} />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Offline SQLite + Live Folder Sync</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Runs locally on Windows with zero internet required. Pick any backup folder (USB, D:\, or
                Google Drive) and every bill automatically syncs to <code className="text-slate-800">.db</code>.
              </p>
            </div>

            <div className="md:col-span-2 rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                <FileText size={20} />
              </div>
              <h3 className="text-base font-bold text-slate-900">GST Invoices &amp; Thermal Print</h3>
              <p className="text-sm text-slate-600">
                Automatic item-wise GST math, discounts, partial payments, and 80mm/58mm/A4 printing.
              </p>
            </div>

            <div className="md:col-span-2 rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Package size={20} />
              </div>
              <h3 className="text-base font-bold text-slate-900">Inventory &amp; Expiry Alerts</h3>
              <p className="text-sm text-slate-600">
                Low-stock thresholds, 30-day expiry warnings, return stock restoration, and Bulk CSV import.
              </p>
            </div>

            <div className="md:col-span-2 rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-3">
              <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
                <BarChart3 size={20} />
              </div>
              <h3 className="text-base font-bold text-slate-900">Profit &amp; GSTR Analytics</h3>
              <p className="text-sm text-slate-600">
                Track net profit margins, Cash/UPI/Card splits, top products, and export GSTR CSV reports.
              </p>
            </div>
          </div>
        </section>

        {/* Dark Contrast Screenshots Stage */}
        <section id="screenshots" className="bg-slate-900 text-white py-12 sm:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-7 sm:mb-10">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-indigo-400">
                  Real Software Interface
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold mt-2">
                  Explore every screen inside SoftGenz
                </h2>
              </div>
              <div className="grid grid-cols-3 sm:flex gap-1.5 sm:gap-2">
                {SCREENSHOT_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveScreen(tab.id)}
                    className={`px-2.5 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-bold text-center transition-colors ${
                      activeScreen === tab.id
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden border border-slate-700/80 bg-slate-950 shadow-2xl">
              <div className="relative aspect-[16/10] w-full bg-slate-950 overflow-hidden">
                {SCREENSHOT_TABS.map((tab) => {
                  const isActive = tab.id === activeScreen;
                  return (
                    <img
                      key={tab.id}
                      src={tab.img}
                      alt={tab.label}
                      className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-200 ${
                        isActive ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
                      }`}
                    />
                  );
                })}
              </div>
              <div className="px-6 py-4 bg-slate-900/90 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-300">
                <span>{SCREENSHOT_TABS.find((t) => t.id === activeScreen)?.caption}</span>
                <Link to="/login" className="text-indigo-400 hover:text-indigo-300 font-bold shrink-0">
                  Try in Web Demo &rarr;
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Industries + Why Offline Comparison */}
        <section id="comparison" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-20 space-y-12 sm:space-y-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {INDUSTRIES.map((ind) => {
              const Icon = ind.icon;
              return (
                <div key={ind.title} className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm space-y-2.5">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <Icon size={18} />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{ind.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{ind.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-6 sm:mb-8">
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                Comparison
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                SoftGenz Desktop vs. Cloud-Only POS
              </h2>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
              <div className="hidden sm:grid grid-cols-3 bg-slate-50 border-b border-slate-200 px-6 py-3.5 text-xs font-bold uppercase tracking-wider">
                <span className="text-slate-500">Capability</span>
                <span className="text-indigo-600 text-center">SoftGenz Desktop</span>
                <span className="text-slate-400 text-center">Cloud-Only POS</span>
              </div>
              {COMPARISON_ROWS.map((row) => (
                <div
                  key={row.feature}
                  className="px-4 sm:px-6 py-4 border-b border-slate-100 last:border-b-0 text-xs flex flex-col sm:grid sm:grid-cols-3 sm:items-center gap-2.5 sm:gap-2"
                >
                  <span className="text-slate-800 font-semibold sm:font-medium pr-2">{row.feature}</span>
                  <div className="grid grid-cols-2 sm:contents gap-2">
                    <div className="rounded-lg bg-emerald-50 sm:bg-transparent px-2.5 py-2 sm:p-0 sm:text-center">
                      <span className="block sm:hidden text-[10px] font-bold uppercase tracking-wider text-emerald-700/70 mb-0.5">
                        SoftGenz
                      </span>
                      <span className="text-emerald-700 sm:text-emerald-600 font-bold inline-flex items-center sm:justify-center gap-1">
                        <Check size={13} className="shrink-0" /> {row.softgenz}
                      </span>
                    </div>
                    <div className="rounded-lg bg-slate-100 sm:bg-transparent px-2.5 py-2 sm:p-0 sm:text-center">
                      <span className="block sm:hidden text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                        Cloud POS
                      </span>
                      <span className="text-slate-500 sm:text-slate-400 inline-flex items-center sm:justify-center gap-1">
                        <X size={13} className="shrink-0" /> {row.cloud}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="bg-white border-y border-slate-200/80 py-12 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                  Pricing &amp; Licenses
                </span>
                <h2 className="text-3xl font-extrabold text-slate-900 mt-1">
                  Simple plans with done-for-you setup
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  We install SoftGenz on your counter PC and activate your license key.
                </p>
              </div>

              <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200 self-start">
                <button
                  type="button"
                  onClick={() => setCurrency("INR")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    currency === "INR" ? "bg-indigo-600 text-white" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  INR (₹)
                </button>
                <button
                  type="button"
                  onClick={() => setCurrency("USD")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    currency === "USD" ? "bg-indigo-600 text-white" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  USD ($)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {PRICING_PLANS.map((plan) => (
                <div
                  key={plan.id}
                  className={`rounded-2xl p-6 flex flex-col justify-between space-y-6 border transition-all ${
                    plan.featured
                      ? "bg-slate-900 text-white border-slate-900 shadow-xl shadow-slate-900/15"
                      : "bg-[#f8fafc] text-slate-900 border-slate-200 hover:border-indigo-300"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-extrabold">{plan.name}</h3>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                          plan.featured
                            ? "bg-indigo-500 text-white"
                            : "bg-indigo-50 text-indigo-700"
                        }`}
                      >
                        {plan.badge}
                      </span>
                    </div>

                    <div>
                      <div className={`text-3xl font-extrabold ${plan.featured ? "text-white" : "text-indigo-600"}`}>
                        {currency === "INR" ? plan.inr : plan.usd}
                      </div>
                      <p className={`text-xs mt-0.5 ${plan.featured ? "text-slate-400" : "text-slate-500"}`}>
                        {plan.duration}
                      </p>
                    </div>

                    <p className={`text-xs leading-relaxed ${plan.featured ? "text-slate-300" : "text-slate-600"}`}>
                      {plan.desc}
                    </p>

                    <ul className="space-y-2 pt-2 text-xs">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check size={14} className="text-emerald-500 shrink-0 mt-0.5" />
                          <span className={plan.featured ? "text-slate-200" : "text-slate-700"}>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <a
                    href={getWhatsAppUrl(`${plan.name} (${currency === "INR" ? plan.inr : plan.usd})`)}
                    target="_blank"
                    rel="noreferrer"
                    className={`w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-bold text-xs transition-colors ${
                      plan.featured
                        ? "bg-indigo-600 hover:bg-indigo-500 text-white"
                        : "bg-slate-900 hover:bg-indigo-600 text-white"
                    }`}
                  >
                    <MessageCircle size={14} />
                    Get on WhatsApp
                  </a>
                </div>
              ))}
            </div>

            <p className="mt-4 text-center text-xs text-slate-500">
              Lifetime plan includes 1 year of free support &amp; updates. Optional annual maintenance (
              {currency === "INR" ? "₹1,500/yr" : "$29/yr"}) after Year 1 is only needed if you want future updates or PC transfer support - your software keeps running forever either way.
            </p>

            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 px-5 py-3.5 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-xs text-slate-600 font-medium">
              <span className="inline-flex items-center gap-1.5"><Monitor size={14} className="text-indigo-600" /> Done-For-You Installation</span>
              <span className="inline-flex items-center gap-1.5"><Database size={14} className="text-indigo-600" /> 100% Offline SQLite Data</span>
              <span className="inline-flex items-center gap-1.5"><FileSpreadsheet size={14} className="text-indigo-600" /> Bulk CSV &amp; GSTR Export</span>
              <span className="inline-flex items-center gap-1.5"><ShieldCheck size={14} className="text-indigo-600" /> Machine-Locked Security</span>
            </div>
          </div>
        </section>

        {/* Split FAQ + Direct Contact */}
        <section id="faq" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Support &amp; Questions
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900">
              Need help setting up SoftGenz?
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Reach out directly for installation, license activation, or custom shop setup.
            </p>
            <div className="space-y-2.5 pt-2 text-sm">
              <a
                href={`tel:+91${CONTACT_PHONE}`}
                className="flex items-center gap-2.5 font-semibold text-slate-800 hover:text-indigo-600"
              >
                <Phone size={16} className="text-indigo-600" /> +91 {CONTACT_PHONE}
              </a>
              <a
                href={`mailto:${CONTACT_EMAIL}?subject=SoftGenz%20License%20Inquiry`}
                className="flex items-center gap-2.5 font-semibold text-slate-800 hover:text-indigo-600"
              >
                <Mail size={16} className="text-indigo-600" /> {CONTACT_EMAIL}
              </a>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={getWhatsAppUrl("SoftGenz Setup")}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors"
              >
                <MessageCircle size={15} /> WhatsApp Us
              </a>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-colors"
              >
                Open Web Demo <ArrowRight size={15} />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {FAQS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={item.q} className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? -1 : idx)}
                    className="w-full px-6 py-4 flex items-center justify-between text-left gap-4"
                  >
                    <span className="text-sm font-bold text-slate-900">{item.q}</span>
                    <ChevronDown
                      size={17}
                      className={`text-slate-400 shrink-0 transition-transform ${open ? "rotate-180 text-indigo-600" : ""}`}
                    />
                  </button>
                  {open && (
                    <div className="px-6 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2.5">
            <div className="p-1 rounded-lg bg-slate-900">
              <BrandLogo size={20} />
            </div>
            <span className="font-bold text-slate-800">SoftGenz</span>
            <span>- POS, Inventory &amp; GST Billing Software</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <a href={`tel:+91${CONTACT_PHONE}`} className="hover:text-slate-900">
              +91 {CONTACT_PHONE}
            </a>
            <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-slate-900">
              {CONTACT_EMAIL}
            </a>
            <Link to="/login" className="text-indigo-600 hover:text-indigo-700 font-semibold">
              Web Demo
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
