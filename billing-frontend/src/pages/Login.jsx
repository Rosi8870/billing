import { useState, useContext, useEffect } from "react";
import axios from "../api/axios";
import { AuthContext } from "../context/authContextObject";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, ArrowRight, Eye, EyeOff, KeyRound, Store, User } from "lucide-react";
import BrandLogo from "../components/BrandLogo";

const isDesktop = import.meta.env.VITE_APP_MODE === "desktop";
const DEMO_EMAIL = "demo@softgenz.com";
const DEMO_PASSWORD = "demo123";

export default function Login() {
  const [email, setEmail] = useState(isDesktop ? "" : DEMO_EMAIL);
  const [password, setPassword] = useState(isDesktop ? "" : DEMO_PASSWORD);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [licenseChecking, setLicenseChecking] = useState(isDesktop);
  const [licenseStatus, setLicenseStatus] = useState({ activated: !isDesktop, hasAdmin: true, expired: false });
  const [setupForm, setSetupForm] = useState({
    licenseKey: "",
    shopName: "",
    shopGstin: "",
    shopAddress: "",
    shopPhone: "",
    whiteLabel: false,
    adminName: "",
    adminEmail: "",
    adminPassword: "",
  });
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isDesktop) return;
    axios
      .get("/license/status")
      .then((res) => setLicenseStatus(res.data))
      .catch(() => setLicenseStatus({ activated: false, hasAdmin: false, expired: false }))
      .finally(() => setLicenseChecking(false));
  }, []);

  const submitLogin = async (loginEmail, loginPassword) => {
    if (!loginEmail || !loginPassword) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      const res = await axios.post("/auth/login", {
        email: loginEmail,
        password: loginPassword,
      });
      login(res.data.token, res.data.user);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.msg || "Invalid credentials. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    await submitLogin(email, password);
  };

  const handleDemoLogin = async () => {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    await submitLogin(DEMO_EMAIL, DEMO_PASSWORD);
  };

  const handleConfigUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const cfg = JSON.parse(await file.text());
      setSetupForm((prev) => ({
        ...prev,
        licenseKey: cfg.licenseKey || prev.licenseKey,
        shopName: cfg.shopName || prev.shopName,
        shopGstin: cfg.shopGstin || prev.shopGstin,
        shopAddress: cfg.shopAddress || prev.shopAddress,
        shopPhone: cfg.shopPhone || prev.shopPhone,
        whiteLabel: Boolean(cfg.whiteLabel),
      }));
      setError("");
    } catch {
      setError("Invalid license-config.json file.");
    } finally {
      e.target.value = "";
    }
  };

  const handleActivate = async (e) => {
    e.preventDefault();
    if (!setupForm.licenseKey.trim()) {
      setError("Please enter your activation license key.");
      return;
    }
    try {
      setLoading(true);
      setError("");
      const res = await axios.post("/license/activate", setupForm);
      if (res.data.token && res.data.user) {
        login(res.data.token, res.data.user);
        navigate("/dashboard");
      } else {
        setLicenseStatus((prev) => ({ ...prev, activated: true, expired: false }));
      }
    } catch (err) {
      setError(err.response?.data?.msg || "Activation failed. Check your license key.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#09090b] text-zinc-100 px-4 relative overflow-hidden">
      {/* Subtle Top Radial Highlight */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-amber-500/[0.06] blur-[120px] pointer-events-none" />

      <div className="w-full max-w-[420px] relative z-10">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center mb-5">
            <BrandLogo size={54} />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            {isDesktop && !licenseStatus.activated ? (
              <>Activate Soft<span className="text-amber-400">Genz</span></>
            ) : (
              <>Sign in to Soft<span className="text-amber-400">Genz</span></>
            )}
          </h1>
          <p className="text-zinc-400 text-sm mt-1.5">
            {isDesktop && !licenseStatus.activated
              ? licenseStatus.expired
                ? "Your license has expired. Enter a new key to continue."
                : "Enter your product key and complete store setup"
              : "POS, inventory & GST billing workspace"}
          </p>
        </div>

        {/* Card */}
        <div className="pro-card p-7">
          {licenseChecking ? (
            <div className="py-10 text-center text-sm text-zinc-400">
              Checking software license...
            </div>
          ) : isDesktop && !licenseStatus.activated ? (
            <>
              {licenseStatus.machineId && (
                <div className="mb-4 p-3 rounded-xl bg-[#09090b] border border-white/[0.08] flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Your Machine ID (Send to get license)
                    </p>
                    <p className="font-mono text-sm font-bold text-amber-400 mt-0.5">
                      {licenseStatus.machineId}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard.writeText(licenseStatus.machineId)}
                    className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white"
                  >
                    Copy
                  </button>
                </div>
              )}
              <div className="mb-4 flex items-center justify-between gap-2">
                <span className="text-[11px] text-zinc-400">Have a setup config file?</span>
                <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-amber-400 text-xs font-bold">
                  Import license-config.json
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={handleConfigUpload}
                    className="hidden"
                  />
                </label>
              </div>
              {error && (
                <div className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-sm text-center font-medium">
                  {error}
                </div>
              )}
              <form onSubmit={handleActivate} className="space-y-3.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    License Key
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                      <KeyRound size={16} />
                    </div>
                    <input
                      type="text"
                      value={setupForm.licenseKey}
                      placeholder="SGZ1-LT-XXXXXXXX-XXXXXXXX"
                      className="input w-full !pl-10 font-mono uppercase text-xs"
                      onChange={(e) => setSetupForm({ ...setupForm, licenseKey: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Shop / Business Name
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                      <Store size={16} />
                    </div>
                    <input
                      type="text"
                      value={setupForm.shopName}
                      placeholder="e.g. Sri Lakshmi Supermart"
                      className="input w-full !pl-10"
                      onChange={(e) => setSetupForm({ ...setupForm, shopName: e.target.value })}
                    />
                  </div>
                </div>

                {!licenseStatus.hasAdmin && (
                  <>
                    <div className="pt-2 border-t border-white/[0.07] space-y-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                        Admin Name
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                          <User size={16} />
                        </div>
                        <input
                          type="text"
                          value={setupForm.adminName}
                          placeholder="Owner Name"
                          className="input w-full !pl-10"
                          onChange={(e) => setSetupForm({ ...setupForm, adminName: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                        Admin Email
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                          <Mail size={16} />
                        </div>
                        <input
                          type="email"
                          value={setupForm.adminEmail}
                          placeholder="owner@shop.com"
                          className="input w-full !pl-10"
                          onChange={(e) => setSetupForm({ ...setupForm, adminEmail: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                        Admin Password
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                          <Lock size={16} />
                        </div>
                        <input
                          type="password"
                          value={setupForm.adminPassword}
                          placeholder="Min. 6 characters"
                          className="input w-full !pl-10"
                          onChange={(e) => setSetupForm({ ...setupForm, adminPassword: e.target.value })}
                        />
                      </div>
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex justify-center items-center gap-2 py-3 mt-2 rounded-xl font-bold text-sm bg-amber-400 text-zinc-950 hover:bg-amber-300 transition-all disabled:opacity-50"
                >
                  {loading ? "Activating..." : "Activate & Continue"}
                  {!loading && <ArrowRight size={17} />}
                </button>
              </form>
            </>
          ) : (
            <>
          {/* Demo Credentials Banner (Web Demo Only) */}
          {!isDesktop && (
            <div className="mb-5 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-between gap-3">
              <div className="text-xs leading-relaxed">
                <p className="font-bold uppercase tracking-wider text-amber-400">
                  Demo Login
                </p>
                <p className="text-zinc-300 mt-0.5">
                  Email: <span className="font-mono text-white">{DEMO_EMAIL}</span>
                </p>
                <p className="text-zinc-300">
                  Password: <span className="font-mono text-white">{DEMO_PASSWORD}</span>
                </p>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={handleDemoLogin}
                className="shrink-0 px-3 py-2 rounded-lg bg-amber-400 text-zinc-950 hover:bg-amber-300 font-bold text-xs transition-colors disabled:opacity-50"
              >
                Demo Login
              </button>
            </div>
          )}

          {error && (
            <div className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-sm text-center font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                  <Mail size={17} />
                </div>
                <input
                  type="email"
                  value={email}
                  placeholder="admin@example.com"
                  className="input w-full !pl-10"
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                  <Lock size={17} />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  placeholder="••••••••"
                  className="input w-full !pl-10 !pr-10"
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-zinc-500 hover:text-zinc-200 transition-colors focus:outline-none"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full group flex justify-center items-center gap-2 py-3 mt-2 rounded-xl font-bold text-sm transition-all
                ${
                  loading
                    ? "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                    : "bg-amber-400 text-zinc-950 hover:bg-amber-300"
                }`}
            >
              {loading ? "Authenticating..." : "Sign In"}
              {!loading && (
                <ArrowRight size={17} className="group-hover:translate-x-0.5 transition-transform" />
              )}
            </button>
          </form>
            </>
          )}
        </div>

        {/* Footer */}
        {!isDesktop && (
          <p className="text-center text-xs text-zinc-500 mt-6">
            Public web demo -{" "}
            <Link to="/" className="text-amber-400 font-semibold hover:text-amber-300">
              Back to home
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
