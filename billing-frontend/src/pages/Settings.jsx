import { useEffect, useState } from "react";
import api from "../api/axios";
import { Settings as SettingsIcon, Save } from "lucide-react";
import { useToast } from "../components/ui/Toast";

export default function Settings() {
  const [settings, setSettings] = useState({
    businessName: "",
    address: "",
    phone: "",
    email: "",
    gstNumber: ""
  });
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  useEffect(() => {
    api.get("/settings").then((res) => {
      if (res.data) {
        setSettings(res.data);
      }
    });
  }, []);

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
    <div className="max-w-2xl space-y-8">
      {/* HEADER */}
      <div className="flex items-center gap-3">
        <div className="p-3 rounded-xl bg-blue-500/20 border border-white/10">
          <SettingsIcon className="text-blue-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">Business Settings</h1>
          <p className="text-gray-400 text-sm">
            Configure your company details for invoices
          </p>
        </div>
      </div>

      {/* FORM */}
      <div className="glass-card p-6 space-y-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1.5 ml-1">Business Name</label>
            <input
              value={settings.businessName}
              onChange={(e) => setSettings({ ...settings, businessName: e.target.value })}
              className="input w-full"
              placeholder="e.g. Acme Corp"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1.5 ml-1">Full Address</label>
            <textarea
              value={settings.address}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              className="input w-full h-24 resize-none"
              placeholder="123 Main St, City, Country"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1.5 ml-1">Phone Number</label>
              <input
                value={settings.phone}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                className="input w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1.5 ml-1">Email Address</label>
              <input
                type="email"
                value={settings.email}
                onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                className="input w-full"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1.5 ml-1">GST/Tax Number</label>
            <input
              value={settings.gstNumber}
              onChange={(e) => setSettings({ ...settings, gstNumber: e.target.value })}
              className="input w-full"
            />
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={loading}
          className={`flex items-center gap-2 rounded-xl px-6 py-3 font-bold text-white transition-all shadow-lg
            ${loading ? "bg-white/5 text-gray-500 cursor-wait border border-white/5" : "bg-gradient-to-r from-blue-500 to-purple-600 hover:scale-[1.02] hover:shadow-blue-500/25"}`}
        >
          <Save size={18} />
          {loading ? "Saving..." : "Save Settings"}
        </button>
      </div>
    </div>
  );
}
