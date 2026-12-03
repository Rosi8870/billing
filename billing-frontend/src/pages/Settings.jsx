import { useEffect, useState } from "react";
import api from "../api/axios";
import { Settings as SettingsIcon, Save } from "lucide-react";
import { useToast } from "../components/ui/toastContext";

export default function Settings() {
  const [settings, setSettings] = useState({
    businessName: "",
    address: "",
    phone: "",
    email: "",
    gstNumber: "",
  });
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  useEffect(() => {
    api
      .get("/settings")
      .then((res) => {
        if (res.data) {
          setSettings(res.data);
        }
      })
      .catch(() => {
        toast.show("error", "Failed to load settings");
      });
  }, [toast]);

  const handleSave = async () => {
    setLoading(true);
    try {
      await api.post("/settings", settings);
      toast.show("success", "Settings updated successfully");
    } catch {
      toast.show("error", "Failed to update settings");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      {/* HEADER */}
      <div className="flex items-center gap-3.5">
        <div className="p-3 rounded-xl bg-amber-400/10 border border-amber-400/20">
          <SettingsIcon className="text-amber-400" size={22} />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">
            Business Settings
          </h1>
          <p className="text-zinc-400 text-sm">
            Configure your company details shown on printed &amp; PDF invoices
          </p>
        </div>
      </div>

      {/* FORM */}
      <div className="pro-card p-6 space-y-5">
        <div className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Business Name
            </label>
            <input
              value={settings.businessName}
              onChange={(e) => setSettings({ ...settings, businessName: e.target.value })}
              className="input w-full"
              placeholder="e.g. Acme Corp"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Full Address
            </label>
            <textarea
              value={settings.address}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              className="input w-full h-24 resize-none"
              placeholder="123 Main St, City, Country"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                Phone Number
              </label>
              <input
                value={settings.phone}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                className="input w-full font-mono-num"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={settings.email}
                onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                className="input w-full"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              GST / Tax Number
            </label>
            <input
              value={settings.gstNumber}
              onChange={(e) => setSettings({ ...settings, gstNumber: e.target.value })}
              className="input w-full font-mono-num"
            />
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={loading}
          className={`inline-flex items-center gap-2 rounded-xl px-6 py-2.5 font-bold text-sm transition-all ${
            loading
              ? "bg-zinc-800 text-zinc-500 cursor-wait"
              : "bg-amber-400 hover:bg-amber-300 text-zinc-950"
          }`}
        >
          <Save size={17} />
          {loading ? "Saving..." : "Save Settings"}
        </button>
      </div>
    </div>
  );
}
