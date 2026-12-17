import { useContext, useEffect, useRef, useState } from "react";
import api from "../api/axios";
import { Settings as SettingsIcon, Save, Lock, Users, UserPlus, Trash2, Receipt, Download, Upload, Keyboard, RotateCcw, KeyRound, Database, FolderOpen, RefreshCw } from "lucide-react";
import { useToast } from "../components/ui/toastContext";
import { AuthContext } from "../context/authContextObject";
import Dropdown from "../components/ui/Dropdown";

const DEFAULT_HOTKEYS = {
  focusBarcode: "F2",
  openCamera: "F4",
  addCustomer: "F8",
  holdBill: "F9",
  completeBill: "F10",
};

const HOTKEY_LABELS = [
  { key: "focusBarcode", label: "Focus Barcode Scanner" },
  { key: "openCamera", label: "Open Camera Scanner" },
  { key: "addCustomer", label: "Quick Add Customer" },
  { key: "holdBill", label: "Hold Current Bill" },
  { key: "completeBill", label: "Complete & Print Bill" },
];

export default function Settings() {
  const [settings, setSettings] = useState({
    businessName: "",
    address: "",
    phone: "",
    email: "",
    gstNumber: "",
    invoicePrefix: "INV-",
    currencySymbol: "₹",
    defaultGstPercent: 0,
    receiptFooter: "Thank you for your business!",
    whiteLabel: false,
    autoPrint: false,
    silentPrint: false,
    defaultPaymentMethod: "Cash",
    defaultBillStatus: "Paid",
    receiptPaperWidth: "80mm",
    hotkeys: { ...DEFAULT_HOTKEYS },
  });
  const [capturingKey, setCapturingKey] = useState(null);
  const [loading, setLoading] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const restoreInputRef = useRef(null);
  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "" });
  const [pwLoading, setPwLoading] = useState(false);
  const [staff, setStaff] = useState([]);
  const [staffForm, setStaffForm] = useState({ name: "", email: "", password: "", role: "staff" });
  const [staffLoading, setStaffLoading] = useState(false);
  const { user } = useContext(AuthContext);
  const isAdmin = user?.role === "admin";
  const isDemoUser = user?.email?.toLowerCase() === "demo@softgenz.com";
  const isDesktop = import.meta.env.VITE_APP_MODE === "desktop";
  const [licenseInfo, setLicenseInfo] = useState(null);
  const [newLicenseKey, setNewLicenseKey] = useState("");
  const [licenseSaving, setLicenseSaving] = useState(false);
  const [autoBackup, setAutoBackup] = useState({ backupFolder: "", lastSyncedAt: null });
  const toast = useToast();

  useEffect(() => {
    api
      .get("/settings")
      .then((res) => {
        if (res.data) {
          setSettings((prev) => ({
            ...prev,
            ...res.data,
            hotkeys: { ...DEFAULT_HOTKEYS, ...(res.data.hotkeys || {}) },
          }));
        }
      })
      .catch(() => {
        toast.show("error", "Failed to load settings");
      });

    if (isAdmin && !isDemoUser) {
      api
        .get("/auth/users")
        .then((res) => setStaff(res.data || []))
        .catch(() => {});
    }

    if (isDesktop) {
      api
        .get("/license/status")
        .then((res) => setLicenseInfo(res.data))
        .catch(() => {});
      if (isAdmin) {
        api
          .get("/settings/auto-backup")
          .then((res) => setAutoBackup(res.data || { backupFolder: "", lastSyncedAt: null }))
          .catch(() => {});
      }
    }
  }, [toast, isAdmin, isDemoUser, isDesktop]);

  useEffect(() => {
    if (!capturingKey) return;
    const onKeyDown = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") {
        setCapturingKey(null);
        return;
      }
      if (["Control", "Shift", "Alt", "Meta"].includes(e.key)) return;
      const parts = [];
      if (e.ctrlKey) parts.push("Ctrl");
      if (e.altKey) parts.push("Alt");
      if (e.shiftKey) parts.push("Shift");
      const keyName = e.key.length === 1 ? e.key.toUpperCase() : e.key;
      parts.push(keyName);
      const combo = parts.join("+");
      setSettings((prev) => ({
        ...prev,
        hotkeys: { ...(prev.hotkeys || DEFAULT_HOTKEYS), [capturingKey]: combo },
      }));
      setCapturingKey(null);
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [capturingKey]);

  const handleSave = async () => {
    setLoading(true);
    try {
      const payload = { ...settings };
      delete payload._id;
      delete payload.__v;
      const res = await api.post("/settings", payload);
      if (res.data) {
        setSettings((prev) => ({
          ...prev,
          ...res.data,
          hotkeys: { ...DEFAULT_HOTKEYS, ...(res.data.hotkeys || {}) },
        }));
      }
      toast.show("success", "Settings updated successfully");
    } catch (err) {
      toast.show("error", err.response?.data?.msg || "Failed to update settings");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (!pwForm.currentPassword || pwForm.newPassword.length < 6) {
      toast.show("error", "New password must be at least 6 characters");
      return;
    }
    setPwLoading(true);
    try {
      await api.post("/auth/change-password", pwForm);
      toast.show("success", "Password updated successfully");
      setPwForm({ currentPassword: "", newPassword: "" });
    } catch (err) {
      toast.show("error", err.response?.data?.msg || "Failed to update password");
    } finally {
      setPwLoading(false);
    }
  };

  const handleAddStaff = async (e) => {
    e.preventDefault();
    if (!staffForm.name || !staffForm.email || staffForm.password.length < 6) {
      toast.show("error", "Name, email, and password (min 6 chars) required");
      return;
    }
    setStaffLoading(true);
    try {
      const res = await api.post("/auth/users", staffForm);
      setStaff((prev) => [...prev, res.data]);
      setStaffForm({ name: "", email: "", password: "", role: "staff" });
      toast.show("success", "Staff account created");
    } catch (err) {
      toast.show("error", err.response?.data?.msg || "Failed to create staff");
    } finally {
      setStaffLoading(false);
    }
  };

  const handleDeleteStaff = async (id) => {
    try {
      await api.delete(`/auth/users/${id}`);
      setStaff((prev) => prev.filter((u) => u._id !== id));
      toast.show("success", "User removed");
    } catch (err) {
      toast.show("error", err.response?.data?.msg || "Failed to remove user");
    }
  };

  const handleDownloadBackup = async () => {
    setBackingUp(true);
    try {
      const [prodRes, custRes, invRes] = await Promise.all([
        api.get("/products"),
        api.get("/customers"),
        api.get("/invoices"),
      ]);
      const backup = {
        exportedAt: new Date().toISOString(),
        settings,
        products: prodRes.data || [],
        customers: custRes.data || [],
        invoices: invRes.data || [],
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `softgenz-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.show("success", "Full backup downloaded");
    } catch {
      toast.show("error", "Failed to export backup");
    } finally {
      setBackingUp(false);
    }
  };

  const handleRestoreBackup = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setRestoring(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await api.post("/settings/restore", parsed);
      if (parsed.settings) {
        setSettings((prev) => ({
          ...prev,
          ...parsed.settings,
          hotkeys: { ...DEFAULT_HOTKEYS, ...(parsed.settings.hotkeys || {}) },
        }));
      }
      const s = res.data?.summary;
      toast.show(
        "success",
        `Restored ${s?.products || 0} products, ${s?.customers || 0} customers, ${s?.invoices || 0} invoices`
      );
    } catch (err) {
      toast.show("error", err.response?.data?.msg || err.response?.data?.error || "Invalid backup file");
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT: BUSINESS SETTINGS */}
        <div className="lg:col-span-6 pro-card p-5 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-white/[0.07]">
            <div className="p-2.5 rounded-xl bg-amber-400/10 border border-amber-400/20">
              <SettingsIcon className="text-amber-400" size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Business Settings</h2>
              <p className="text-xs text-zinc-400">
                Shown on printed receipts &amp; PDF invoices
              </p>
            </div>
          </div>

          <div className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                Business Name
              </label>
              <input
                value={settings.businessName}
                onChange={(e) => setSettings({ ...settings, businessName: e.target.value })}
                className="input w-full !py-2 text-sm"
                placeholder="e.g. Acme Corp"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                Full Address
              </label>
              <textarea
                value={settings.address}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                className="input w-full h-20 resize-none !py-2 text-sm"
                placeholder="123 Main St, City, Country"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  Phone Number
                </label>
                <input
                  value={settings.phone}
                  onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                  className="input w-full !py-2 text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={settings.email}
                  onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                  className="input w-full !py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                GST / Tax Number
              </label>
              <input
                value={settings.gstNumber}
                onChange={(e) => setSettings({ ...settings, gstNumber: e.target.value })}
                className="input w-full !py-2 text-sm font-mono-num"
              />
            </div>
          </div>

          <button
            onClick={handleSave}
            disabled={loading}
            className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 font-bold text-sm transition-all ${
              loading
                ? "bg-zinc-800 text-zinc-500 cursor-wait"
                : "bg-amber-400 hover:bg-amber-300 text-zinc-950"
            }`}
          >
            <Save size={16} />
            {loading ? "Saving..." : "Save Business & POS Settings"}
          </button>
        </div>

        {/* INVOICE & POS PREFERENCES */}
        <div className="lg:col-span-6 pro-card p-5 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-white/[0.07]">
            <div className="p-2.5 rounded-xl bg-amber-400/10 border border-amber-400/20">
              <Receipt className="text-amber-400" size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Invoice &amp; POS Preferences</h2>
              <p className="text-xs text-zinc-400">
                Customize numbering, receipt footer &amp; auto-print
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                Invoice Prefix
              </label>
              <input
                value={settings.invoicePrefix || ""}
                onChange={(e) => setSettings({ ...settings, invoicePrefix: e.target.value })}
                className="input w-full !py-2 text-sm font-mono-num"
                placeholder="INV-"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                Currency
              </label>
              <input
                value={settings.currencySymbol || ""}
                onChange={(e) => setSettings({ ...settings, currencySymbol: e.target.value })}
                className="input w-full !py-2 text-sm font-mono-num"
                placeholder="₹"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                Default GST %
              </label>
              <input
                type="number"
                value={settings.defaultGstPercent ?? 0}
                onChange={(e) => setSettings({ ...settings, defaultGstPercent: Number(e.target.value) })}
                className="input w-full !py-2 text-sm font-mono-num"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
              Receipt Footer Message
            </label>
            <input
              value={settings.receiptFooter || ""}
              onChange={(e) => setSettings({ ...settings, receiptFooter: e.target.value })}
              className="input w-full !py-2 text-sm"
              placeholder="Thank you for your business!"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                Default Payment
              </label>
              <Dropdown
                variant="table"
                value={settings.defaultPaymentMethod || "Cash"}
                onChange={(val) => setSettings({ ...settings, defaultPaymentMethod: val })}
                options={["Cash", "UPI", "Card", "Credit"].map((m) => ({ value: m, label: m }))}
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                Default Status
              </label>
              <Dropdown
                variant="table"
                value={settings.defaultBillStatus || "Paid"}
                onChange={(val) => setSettings({ ...settings, defaultBillStatus: val })}
                options={["Paid", "Pending"].map((s) => ({ value: s, label: s }))}
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                Receipt Paper
              </label>
              <Dropdown
                variant="table"
                value={settings.receiptPaperWidth || "80mm"}
                onChange={(val) => setSettings({ ...settings, receiptPaperWidth: val })}
                options={[
                  { value: "80mm", label: "80mm Thermal" },
                  { value: "58mm", label: "58mm Thermal" },
                  { value: "A4", label: "A4 Sheet" },
                ]}
              />
            </div>
          </div>

          <label className="flex items-center justify-between p-3 rounded-xl bg-[#09090b] border border-white/[0.08] cursor-pointer">
            <div>
              <p className="text-xs font-bold text-white">Auto-Print Receipt</p>
              <p className="text-[11px] text-zinc-500">
                Automatically open print dialog when completing a POS bill
              </p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(settings.autoPrint)}
              onChange={(e) => setSettings({ ...settings, autoPrint: e.target.checked })}
              className="h-4 w-4 accent-amber-400"
            />
          </label>

          {isDesktop && (
            <label className="flex items-center justify-between p-3 rounded-xl bg-[#09090b] border border-white/[0.08] cursor-pointer">
              <div>
                <p className="text-xs font-bold text-white">Silent Thermal Printing</p>
                <p className="text-[11px] text-zinc-500">
                  Skip Windows print dialog and print straight to your default 80mm/58mm printer
                </p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings.silentPrint)}
                onChange={(e) => setSettings({ ...settings, silentPrint: e.target.checked })}
                className="h-4 w-4 accent-amber-400"
              />
            </label>
          )}

          {isAdmin && (
            <label className="flex items-center justify-between p-3 rounded-xl bg-[#09090b] border border-white/[0.08] cursor-pointer">
              <div>
                <p className="text-xs font-bold text-white">White-Label Receipts</p>
                <p className="text-[11px] text-zinc-500">
                  Hide &ldquo;Powered by SoftGenz&rdquo; footer on printed receipts &amp; PDFs
                </p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings.whiteLabel)}
                onChange={(e) => setSettings({ ...settings, whiteLabel: e.target.checked })}
                className="h-4 w-4 accent-amber-400"
              />
            </label>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              onClick={handleSave}
              disabled={loading}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 font-bold text-xs transition-all ${
                loading
                  ? "bg-zinc-800 text-zinc-500 cursor-wait"
                  : "bg-amber-400 hover:bg-amber-300 text-zinc-950"
              }`}
            >
              <Save size={15} />
              {loading ? "Saving..." : "Save Preferences"}
            </button>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadBackup}
                disabled={backingUp}
                className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 font-bold text-xs bg-white/5 hover:bg-white/10 text-zinc-200 border border-white/10 transition-all"
              >
                <Download size={14} />
                {backingUp ? "Exporting..." : "Export Backup"}
              </button>
              {isDesktop && isAdmin && (
                <>
                  <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await api.get("/settings/db-backup", { responseType: "blob" });
                      const url = URL.createObjectURL(res.data);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `softgenz-backup-${new Date().toISOString().slice(0, 10)}.db`;
                      a.click();
                      URL.revokeObjectURL(url);
                      toast.show("success", "SQLite database backup downloaded");
                    } catch {
                      toast.show("error", "Failed to download database backup");
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 font-bold text-xs bg-white/5 hover:bg-white/10 text-emerald-400 border border-emerald-500/25 transition-all"
                >
                  <Database size={14} />
                  Backup .db
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const filePath = await window.electronAPI?.chooseDbFile?.();
                    if (!filePath) return;
                    try {
                      await api.post("/settings/db-restore", { filePath });
                      toast.show("success", "Database restored! Reloading...");
                      setTimeout(() => window.location.reload(), 900);
                    } catch (err) {
                      toast.show("error", err.response?.data?.msg || "Invalid .db file");
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 font-bold text-xs bg-white/5 hover:bg-white/10 text-sky-400 border border-sky-500/25 transition-all"
                >
                  <Upload size={14} />
                    Restore .db
                  </button>
                </>
              )}
              <input
                ref={restoreInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleRestoreBackup}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => restoreInputRef.current?.click()}
                disabled={restoring}
                className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 font-bold text-xs bg-white/5 hover:bg-white/10 text-amber-400 border border-amber-400/25 transition-all"
              >
                <Upload size={14} />
                {restoring ? "Restoring..." : "Restore Backup"}
              </button>
            </div>
          </div>

          {isDesktop && isAdmin && (
            <div className="p-3.5 rounded-xl bg-[#09090b] border border-white/[0.08] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-white">Live Auto-Backup Folder Sync</p>
                  <p className="text-[11px] text-zinc-500">
                    Automatically saves <code className="text-zinc-300">softgenz-live-backup.db</code> after every bill or edit
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const folder = await window.electronAPI?.chooseBackupFolder?.();
                      if (!folder) return;
                      try {
                        const res = await api.post("/settings/auto-backup", { backupFolder: folder });
                        setAutoBackup(res.data);
                        toast.show("success", "Live backup folder enabled & synced");
                      } catch {
                        toast.show("error", "Failed to save backup folder");
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold text-xs"
                  >
                    <FolderOpen size={13} />
                    Browse Folder
                  </button>
                  {autoBackup.backupFolder && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const res = await api.post("/settings/auto-backup", { syncNow: true });
                            setAutoBackup(res.data);
                            toast.show("success", "Synced live backup now");
                          } catch {
                            toast.show("error", "Sync failed");
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white font-semibold text-xs"
                      >
                        <RefreshCw size={12} />
                        Sync
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await api.post("/settings/auto-backup", { backupFolder: "" });
                          setAutoBackup(res.data);
                          toast.show("success", "Auto-backup disabled");
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 font-semibold text-xs"
                      >
                        Disable
                      </button>
                    </>
                  )}
                </div>
              </div>
              {autoBackup.backupFolder && (
                <div className="text-[11px] text-zinc-400 font-mono truncate">
                  Folder: <span className="text-emerald-400">{autoBackup.backupFolder}</span>
                  {autoBackup.lastSyncedAt && (
                    <span className="ml-2 text-zinc-500 font-sans">
                      (Last synced: {new Date(autoBackup.lastSyncedAt).toLocaleTimeString()})
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* POS HOTKEYS EDITOR */}
        <div className="lg:col-span-12 pro-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.07]">
            <div className="flex items-center gap-2.5">
              <Keyboard size={18} className="text-amber-400" />
              <div>
                <h2 className="text-base font-bold text-white">POS Keyboard Shortcuts (Hotkeys Editor)</h2>
                <p className="text-xs text-zinc-400">
                  Click any shortcut key and press your preferred key or combo (Esc to cancel)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setSettings((prev) => ({ ...prev, hotkeys: { ...DEFAULT_HOTKEYS } }))
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-semibold"
              >
                <RotateCcw size={13} /> Reset Defaults
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-bold"
              >
                <Save size={13} /> Save Hotkeys
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {HOTKEY_LABELS.map((item) => {
              const isRecording = capturingKey === item.key;
              const current = settings.hotkeys?.[item.key] || DEFAULT_HOTKEYS[item.key];
              return (
                <div
                  key={item.key}
                  className="p-3 rounded-xl bg-[#09090b] border border-white/[0.08] flex flex-col justify-between gap-2.5"
                >
                  <span className="text-xs font-medium text-zinc-300">{item.label}</span>
                  <button
                    type="button"
                    onClick={() => setCapturingKey(item.key)}
                    className={`w-full py-2 px-3 rounded-lg font-mono-num text-xs font-bold border transition-all ${
                      isRecording
                        ? "bg-amber-400 text-zinc-950 border-amber-400 animate-pulse"
                        : "bg-[#121216] text-amber-400 border-white/10 hover:border-amber-400/40"
                    }`}
                  >
                    {isRecording ? "Press any key..." : current}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* SOFTWARE LICENSE (DESKTOP ONLY) */}
        {isDesktop && licenseInfo?.license && (
          <div className="lg:col-span-12 pro-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.07]">
              <div className="flex items-center gap-2.5">
                <KeyRound size={17} className="text-amber-400" />
                <div>
                  <h2 className="text-base font-bold text-white">Software License</h2>
                  <p className="text-[11px] text-zinc-500">
                    Offline desktop activation status and key renewal
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
                {licenseInfo.license.plan}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#09090b] border border-white/[0.07]">
                <p className="text-zinc-500 uppercase text-[10px] font-bold">Licensed To</p>
                <p className="text-white font-semibold mt-0.5">
                  {licenseInfo.license.shopName || settings.businessName || "SoftGenz Store"}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#09090b] border border-white/[0.07]">
                <p className="text-zinc-500 uppercase text-[10px] font-bold">License Key</p>
                <p className="text-amber-400 font-mono font-semibold mt-0.5">
                  {licenseInfo.license.maskedKey}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#09090b] border border-white/[0.07]">
                <p className="text-zinc-500 uppercase text-[10px] font-bold">Machine ID</p>
                <p className="text-zinc-200 font-mono font-semibold mt-0.5">
                  {licenseInfo.machineId || "-"}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#09090b] border border-white/[0.07]">
                <p className="text-zinc-500 uppercase text-[10px] font-bold">Validity</p>
                <p className="text-white font-semibold mt-0.5">
                  {licenseInfo.license.expiresAt
                    ? `Expires ${new Date(licenseInfo.license.expiresAt).toLocaleDateString()}`
                    : "Lifetime Access"}
                </p>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newLicenseKey.trim()) return;
                try {
                  setLicenseSaving(true);
                  const res = await api.post("/license/activate", {
                    licenseKey: newLicenseKey,
                    shopName: settings.businessName || licenseInfo.license.shopName || "",
                  });
                  setLicenseInfo((prev) => ({ ...prev, activated: true, license: res.data.license }));
                  setNewLicenseKey("");
                  toast.show("success", "License key updated");
                } catch (err) {
                  toast.show("error", err.response?.data?.msg || "Invalid license key");
                } finally {
                  setLicenseSaving(false);
                }
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                value={newLicenseKey}
                onChange={(e) => setNewLicenseKey(e.target.value)}
                placeholder="Enter new license key (SGZ1-XX-XXXXXXXX-XXXXXXXX)"
                className="input flex-1 font-mono uppercase text-xs"
              />
              <button
                type="submit"
                disabled={licenseSaving}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs shrink-0"
              >
                {licenseSaving ? "Updating..." : "Update License Key"}
              </button>
            </form>
          </div>
        )}

        {/* RIGHT: PASSWORD & STAFF MANAGEMENT (HIDDEN IN DEMO) */}
        {!isDemoUser && (
          <div className="lg:col-span-12 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* CHANGE PASSWORD */}
          <form onSubmit={handlePasswordChange} className="lg:col-span-6 pro-card p-5 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-white/[0.07]">
              <Lock size={17} className="text-amber-400" />
              <h2 className="text-base font-bold text-white">Change Account Password</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  value={pwForm.currentPassword}
                  onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                  className="input w-full !py-2 text-sm"
                  placeholder="••••••••"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                  className="input w-full !py-2 text-sm"
                  placeholder="Min. 6 characters"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={pwLoading}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2 font-bold text-xs transition-all ${
                pwLoading
                  ? "bg-zinc-800 text-zinc-500 cursor-wait"
                  : "bg-white/10 hover:bg-white/15 text-white"
              }`}
            >
              {pwLoading ? "Updating..." : "Update Password"}
            </button>
          </form>

          {/* STAFF MANAGEMENT (ADMIN ONLY) */}
          {isDesktop && (
            <label className="flex items-center justify-between p-3 rounded-xl bg-[#09090b] border border-white/[0.08] cursor-pointer">
              <div>
                <p className="text-xs font-bold text-white">Silent Thermal Printing</p>
                <p className="text-[11px] text-zinc-500">
                  Skip Windows print dialog and print straight to your default 80mm/58mm printer
                </p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings.silentPrint)}
                onChange={(e) => setSettings({ ...settings, silentPrint: e.target.checked })}
                className="h-4 w-4 accent-amber-400"
              />
            </label>
          )}

          {isAdmin && (
            <div className="lg:col-span-6 pro-card p-5 space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-white/[0.07]">
                <Users size={17} className="text-amber-400" />
                <h2 className="text-base font-bold text-white">Staff &amp; Cashier Accounts</h2>
              </div>

              <form onSubmit={handleAddStaff} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  placeholder="Name"
                  value={staffForm.name}
                  onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                  className="input w-full !py-2 text-xs"
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={staffForm.email}
                  onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                  className="input w-full !py-2 text-xs"
                />
                <input
                  type="password"
                  placeholder="Password (6+ chars)"
                  value={staffForm.password}
                  onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                  className="input w-full !py-2 text-xs"
                />
                <div className="flex gap-2">
                  <div className="w-24">
                    <Dropdown
                      variant="table"
                      value={staffForm.role}
                      onChange={(val) => setStaffForm({ ...staffForm, role: val })}
                      options={[
                        { value: "staff", label: "Staff" },
                        { value: "admin", label: "Admin" },
                      ]}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={staffLoading}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold text-xs px-3"
                  >
                    <UserPlus size={14} /> Add
                  </button>
                </div>
              </form>

              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {staff.map((u) => (
                  <div
                    key={u._id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[#09090b] border border-white/[0.07]"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">
                        {u.name}{" "}
                        <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/5 text-amber-400 ml-1">
                          {u.role}
                        </span>
                      </p>
                      <p className="text-[11px] text-zinc-500 truncate">{u.email}</p>
                    </div>
                    {u._id !== user?.id && (
                      <button
                        type="button"
                        onClick={() => handleDeleteStaff(u._id)}
                        className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 shrink-0"
                        title="Remove user"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
          </div>
        )}
      </div>
    </div>
  );
}
