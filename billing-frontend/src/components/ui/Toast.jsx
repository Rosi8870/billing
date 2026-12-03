import { useCallback, useMemo, useState } from "react";
import { CheckCircle, XCircle, Info } from "lucide-react";
import { ToastContext } from "./toastContext";

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const show = useCallback((type, message) => {
    const id = Date.now();
    setToasts((t) => [...t, { id, type, message }]);

    setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
    }, 3000);
  }, []);

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}

      {/* Toast Container */}
      <div className="fixed top-6 right-6 z-50 space-y-3">
        {toasts.map((t) => (
          <ToastItem key={t.id} {...t} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ type, message }) {
  const styles = {
    success: {
      icon: <CheckCircle size={18} className="text-emerald-400" />,
      bg: "bg-[#121216] border-emerald-500/30 text-zinc-100",
    },
    error: {
      icon: <XCircle size={18} className="text-red-400" />,
      bg: "bg-[#121216] border-red-500/30 text-zinc-100",
    },
    info: {
      icon: <Info size={18} className="text-amber-400" />,
      bg: "bg-[#121216] border-amber-500/30 text-zinc-100",
    },
  };

  return (
    <div
      className={`
        flex items-center gap-3 rounded-xl border px-4 py-3
        shadow-2xl animate-slide-in
        ${styles[type].bg}
      `}
    >
      {styles[type].icon}
      <span className="text-sm font-semibold">{message}</span>
    </div>
  );
}
