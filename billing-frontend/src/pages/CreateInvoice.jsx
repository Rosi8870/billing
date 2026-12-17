import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api/axios";
import Dropdown from "../components/ui/Dropdown";
import BarcodeScannerModal from "../components/BarcodeScannerModal";
import {
  Plus,
  Minus,
  Trash2,
  ArrowLeft,
  Barcode,
  Camera,
  UserPlus,
  X,
  Search,
  ShoppingBag,
  Printer,
  FileDown,
  CheckCircle2,
  PauseCircle,
  Play,
  Clock,
  MessageCircle,
  WifiOff,
  RefreshCw,
} from "lucide-react";
import { useToast } from "../components/ui/toastContext";

export default function CreateInvoice() {
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [customerId, setCustomerId] = useState("walk-in");
  const [status, setStatus] = useState("Paid");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [discountPercent, setDiscountPercent] = useState(0);
  const [cashTendered, setCashTendered] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const [notes, setNotes] = useState("");
  const [settings, setSettings] = useState(null);
  const [items, setItems] = useState([]);
  const [saving, setSaving] = useState(false);

  // POS Quick-Tap Product Search & Barcode Scanner
  const [productQuery, setProductQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [barcodeInput, setBarcodeInput] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const barcodeRef = useRef(null);

  // Quick-add customer modal
  const [custModalOpen, setCustModalOpen] = useState(false);
  const [newCust, setNewCust] = useState({ name: "", phone: "", gstNumber: "" });
  const [creatingCust, setCreatingCust] = useState(false);

  // Completed invoice modal (Print / PDF / New Bill)
  const [createdInvoice, setCreatedInvoice] = useState(null);

  // Held / Parked Bills queue (persisted in localStorage)
  const [heldBills, setHeldBills] = useState(() => {
    try {
      const raw = localStorage.getItem("posHeldBills");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [heldOpen, setHeldOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem("posHeldBills", JSON.stringify(heldBills));
  }, [heldBills]);

  const toast = useToast();
  const navigate = useNavigate();

  // Offline status & offline invoice queue
  const [isOnline, setIsOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);
  const [offlineQueue, setOfflineQueue] = useState(() => {
    try {
      const raw = localStorage.getItem("posOfflineBills");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    localStorage.setItem("posOfflineBills", JSON.stringify(offlineQueue));
  }, [offlineQueue]);

  const syncOfflineBills = useCallback(async () => {
    if (offlineQueue.length === 0 || !navigator.onLine) return;
    setSyncing(true);
    const remaining = [];
    let syncedCount = 0;
    for (const bill of offlineQueue) {
      try {
        await api.post("/invoices", bill.payload);
        syncedCount += 1;
      } catch (err) {
        if (!err.response) {
          remaining.push(bill);
        }
      }
    }
    setOfflineQueue(remaining);
    setSyncing(false);
    if (syncedCount > 0) {
      toast.show("success", `Synced ${syncedCount} offline bill(s)`);
    }
  }, [offlineQueue, toast]);

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      syncOfflineBills();
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [syncOfflineBills]);

  useEffect(() => {
    Promise.all([api.get("/customers"), api.get("/products"), api.get("/settings")])
      .then(([custRes, prodRes, setRes]) => {
        setCustomers(custRes.data);
        setProducts(prodRes.data);
        setSettings(setRes.data);
        if (setRes.data?.defaultPaymentMethod) {
          setPaymentMethod(setRes.data.defaultPaymentMethod);
        }
        if (setRes.data?.defaultBillStatus) {
          setStatus(setRes.data.defaultBillStatus);
        }
      })
      .catch(() => {
        toast.show("error", "Failed to load customers or products");
      });
  }, [toast]);

  const recalcRow = useCallback(
    (row, productList = products) => {
      const p = productList.find((x) => x._id === row.productId);
      if (!p) return { ...row, price: 0, gst: 0, total: 0 };

      const amount = p.price * row.qty;
      const gstAmt = (amount * (p.gstPercent || 0)) / 100;

      return {
        ...row,
        name: p.name,
        stock: p.stock,
        price: p.price,
        gst: p.gstPercent || 0,
        total: amount + gstAmt,
      };
    },
    [products]
  );

  const addProductToCart = useCallback(
    (product) => {
      if (!product) return;
      if (product.stock <= 0) {
        toast.show("error", `${product.name} is out of stock`);
        return;
      }

      setItems((prev) => {
        const idx = prev.findIndex((r) => r.productId === product._id);
        if (idx !== -1) {
          const nextQty = prev[idx].qty + 1;
          if (nextQty > product.stock) {
            toast.show("error", `Only ${product.stock} in stock for ${product.name}`);
            return prev;
          }
          return prev.map((r, i) =>
            i === idx ? recalcRow({ ...r, qty: nextQty }) : r
          );
        }
        return [...prev, recalcRow({ productId: product._id, qty: 1 })];
      });
    },
    [recalcRow, toast]
  );

  const updateQty = (i, deltaOrVal, isAbsolute = false) => {
    setItems((prev) =>
      prev
        .map((r, idx) => {
          if (idx !== i) return r;
          const nextQty = isAbsolute ? Number(deltaOrVal) : r.qty + deltaOrVal;
          if (nextQty <= 0) return null;
          const prod = products.find((p) => p._id === r.productId);
          if (prod && nextQty > prod.stock) {
            toast.show("error", `Only ${prod.stock} in stock for ${prod.name}`);
            return r;
          }
          return recalcRow({ ...r, qty: nextQty });
        })
        .filter(Boolean)
    );
  };

  const removeRow = (i) => {
    setItems((prev) => prev.filter((_, idx) => idx !== i));
  };

  const addScannedProduct = useCallback(
    async (rawCode) => {
      const code = String(rawCode || "").trim();
      if (!code) return;

      let product = products.find((p) => p.barcode === code);
      if (!product) {
        try {
          const res = await api.get(`/products/barcode/${encodeURIComponent(code)}`);
          product = res.data;
        } catch {
          toast.show("error", `No product found for barcode "${code}"`);
          return;
        }
      }

      addProductToCart(product);
      toast.show("success", `Scanned: ${product.name}`);
    },
    [products, addProductToCart, toast]
  );

  const handleBarcodeSubmit = (e) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;
    addScannedProduct(barcodeInput);
    setBarcodeInput("");
    barcodeRef.current?.focus();
  };

  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    if (!newCust.name || !newCust.phone) {
      toast.show("error", "Name and phone are required");
      return;
    }
    setCreatingCust(true);
    try {
      const res = await api.post("/customers", newCust);
      setCustomers((prev) => [...prev, res.data]);
      setCustomerId(res.data._id);
      setNewCust({ name: "", phone: "", gstNumber: "" });
      setCustModalOpen(false);
      toast.show("success", "Customer added & selected");
    } catch (err) {
      toast.show("error", err.response?.data?.msg || "Failed to add customer");
    } finally {
      setCreatingCust(false);
    }
  };

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category || "General"));
    return ["All", ...Array.from(set).sort()];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    return products.filter((p) => {
      const cat = p.category || "General";
      const matchesCat = selectedCategory === "All" || cat === selectedCategory;
      const matchesQuery =
        !q ||
        p.name?.toLowerCase().includes(q) ||
        p.barcode?.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [products, productQuery, selectedCategory]);

  const totals = useMemo(() => {
    const sub = items.reduce((s, r) => s + r.price * r.qty, 0);
    const discPct = Math.min(100, Math.max(0, Number(discountPercent) || 0));
    const discAmt = (sub * discPct) / 100;
    const gst = items.reduce((s, r) => s + (r.price * r.qty * r.gst) / 100, 0);
    const grand = Math.max(0, sub - discAmt + gst);
    const tendered = Number(cashTendered) || 0;
    const change = tendered > grand ? tendered - grand : 0;
    return { sub, discPct, discAmt, gst, grand, change };
  }, [items, discountPercent, cashTendered]);

  const holdCurrentBill = () => {
    if (items.length === 0) {
      toast.show("info", "Add at least one item before holding a bill");
      return;
    }
    const custName =
      customerId === "walk-in"
        ? `Walk-in #${heldBills.length + 1}`
        : customers.find((c) => c._id === customerId)?.name || "Customer";

    const parked = {
      id: Date.now(),
      label: custName,
      customerId,
      status,
      paymentMethod,
      discountPercent,
      items,
      grandTotal: totals.grand,
      heldAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setHeldBills((prev) => [parked, ...prev]);
    setCustomerId("walk-in");
    setDiscountPercent(0);
    setCashTendered("");
    setItems([]);
    toast.show("info", `Bill held for ${custName}`);
    barcodeRef.current?.focus();
  };

  const resumeHeldBill = (bill) => {
    // If current cart has items, auto-hold it so nothing is lost
    if (items.length > 0) {
      const activeName =
        customerId === "walk-in"
          ? `Walk-in #${heldBills.length + 1}`
          : customers.find((c) => c._id === customerId)?.name || "Customer";
      const autoParked = {
        id: Date.now(),
        label: activeName,
        customerId,
        status,
        paymentMethod,
        discountPercent,
        items,
        grandTotal: totals.grand,
        heldAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setHeldBills((prev) => [autoParked, ...prev.filter((b) => b.id !== bill.id)]);
    } else {
      setHeldBills((prev) => prev.filter((b) => b.id !== bill.id));
    }

    setCustomerId(bill.customerId || "walk-in");
    setStatus(bill.status || "Paid");
    setPaymentMethod(bill.paymentMethod || "Cash");
    setDiscountPercent(bill.discountPercent || 0);
    setCashTendered("");
    setItems(bill.items || []);
    setHeldOpen(false);
    toast.show("success", `Resumed bill: ${bill.label}`);
    barcodeRef.current?.focus();
  };

  const discardHeldBill = (id) => {
    setHeldBills((prev) => prev.filter((b) => b.id !== id));
    toast.show("info", "Held bill removed");
  };

  const saveInvoice = async () => {
    const validItems = items.filter((r) => r.productId && r.qty > 0);
    if (validItems.length === 0) {
      toast.show("error", "Tap or scan at least one product");
      return;
    }

    const billPayload = {
      customerId: customerId || "walk-in",
      status,
      paymentMethod,
      discountPercent: totals.discPct,
      amountPaid: status === "Pending" ? Number(amountPaid || 0) : totals.grand,
      notes,
      items: validItems.map((r) => ({
        productId: r.productId,
        quantity: r.qty,
      })),
    };

    const deductLocalStock = () => {
      setProducts((prev) =>
        prev.map((p) => {
          const sold = validItems.find((i) => i.productId === p._id);
          return sold ? { ...p, stock: Math.max(0, p.stock - sold.qty) } : p;
        })
      );
    };

    const resetCart = () => {
      setCustomerId("walk-in");
      setDiscountPercent(0);
      setCashTendered("");
      setAmountPaid("");
      setNotes("");
      setItems([]);
    };

    if (!navigator.onLine) {
      const offlineInv = {
        _id: `offline-${Date.now()}`,
        invoiceNumber: `OFFLINE-${Date.now().toString().slice(-4)}`,
        customer: {
          name:
            customerId === "walk-in"
              ? "Walk-in Customer"
              : customers.find((c) => c._id === customerId)?.name || "Customer",
        },
        items: validItems.map((r) => ({
          name: r.name,
          price: r.price,
          quantity: r.qty,
          gstPercent: r.gst,
          total: r.total,
        })),
        subTotal: totals.sub,
        discountPercent: totals.discPct,
        discountAmount: totals.discAmt,
        gstTotal: totals.gst,
        grandTotal: totals.grand,
        paymentMethod,
        status,
        notes,
        createdAt: new Date().toISOString(),
      };
      setOfflineQueue((prev) => [...prev, { id: Date.now(), payload: billPayload }]);
      deductLocalStock();
      setCreatedInvoice(offlineInv);
      if (settings?.autoPrint) printReceipt(offlineInv);
      resetCart();
      toast.show("info", "Saved offline - will auto-sync when Wi-Fi returns");
      return;
    }

    setSaving(true);
    try {
      const res = await api.post("/invoices", billPayload);
      toast.show("success", "Invoice generated successfully");
      deductLocalStock();
      setCreatedInvoice(res.data);
      if (settings?.autoPrint) {
        printReceipt(res.data);
      }
      resetCart();
    } catch (err) {
      if (!err.response) {
        setOfflineQueue((prev) => [...prev, { id: Date.now(), payload: billPayload }]);
        deductLocalStock();
        resetCart();
        toast.show("info", "Network lost - bill queued offline for auto-sync");
      } else {
        toast.show("error", err.response?.data?.msg || "Failed to create invoice");
      }
    } finally {
      setSaving(false);
    }
  };

  // POS Keyboard Shortcuts (customizable from Settings)
  useEffect(() => {
    const hk = {
      focusBarcode: "F2",
      openCamera: "F4",
      addCustomer: "F8",
      holdBill: "F9",
      completeBill: "F10",
      ...(settings?.hotkeys || {}),
    };

    const matchesKey = (e, target) => {
      if (!target) return false;
      const parts = target.split("+");
      const main = parts[parts.length - 1];
      const needCtrl = parts.includes("Ctrl");
      const needAlt = parts.includes("Alt");
      const needShift = parts.includes("Shift");
      const pressed = e.key.length === 1 ? e.key.toUpperCase() : e.key;
      return (
        pressed === main &&
        e.ctrlKey === needCtrl &&
        e.altKey === needAlt &&
        e.shiftKey === needShift
      );
    };

    const onKeyDown = (e) => {
      if (matchesKey(e, hk.focusBarcode)) {
        e.preventDefault();
        barcodeRef.current?.focus();
      } else if (matchesKey(e, hk.openCamera)) {
        e.preventDefault();
        setCameraOpen(true);
      } else if (matchesKey(e, hk.addCustomer)) {
        e.preventDefault();
        setCustModalOpen(true);
      } else if (matchesKey(e, hk.holdBill) && items.length > 0) {
        e.preventDefault();
        holdCurrentBill();
      } else if (matchesKey(e, hk.completeBill) && items.length > 0 && !saving) {
        e.preventDefault();
        saveInvoice();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const shareWhatsApp = (inv) => {
    const biz = settings?.businessName || "SoftGenz";
    const lines = [
      `*${biz}*`,
      `Invoice: ${inv.invoiceNumber}`,
      `Date: ${new Date(inv.createdAt).toLocaleDateString()}`,
      `Customer: ${inv.customer?.name || "Walk-in"}`,
      "",
      ...(inv.items || []).map(
        (it) => `- ${it.name} x${it.quantity} = ₹${Number(it.total || 0).toFixed(2)}`
      ),
      "",
      ...(inv.gstTotal > 0 ? [`GST: ₹${Number(inv.gstTotal).toFixed(2)}`] : []),
      `*Grand Total: ₹${Number(inv.grandTotal || 0).toFixed(2)}*`,
      `Status: ${inv.status}`,
    ];
    const phone = String(inv.customer?.phone || "").replace(/\D/g, "");
    const url = phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(lines.join("\n"))}`
      : `https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`;
    window.open(url, "_blank");
  };

  const printReceipt = async (inv) => {
    const bizName = settings?.businessName || "SoftGenz";
    const bizAddr = settings?.address || "";
    const bizPhone = settings?.phone || "";
    const bizGst = settings?.gstNumber || "";

    const hasGst = (inv.gstTotal || 0) > 0;
    const rows = (inv.items || [])
      .map(
        (it) => `
        <tr>
          <td style="padding:4px 0;">${it.name}<br/><small style="color:#666;">${it.quantity} x ₹${it.price}${it.gstPercent > 0 ? ` (GST ${it.gstPercent}%)` : ""}</small></td>
          <td style="text-align:right;padding:4px 0;font-weight:600;">₹${Number(it.total || 0).toFixed(2)}</td>
        </tr>`
      )
      .join("");
    const paperWidth =
      settings?.receiptPaperWidth === "58mm"
        ? "210px"
        : settings?.receiptPaperWidth === "A4"
        ? "680px"
        : "320px";
    const useSilent = Boolean(settings?.silentPrint && window.electronAPI?.silentPrintHtml);
    const receiptHtml = `
      <!doctype html>
      <html>
        <head>
          <title>${inv.invoiceNumber}</title>
          <style>
            body { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; width: ${paperWidth}; margin: 16px auto; color: #111; font-size: 12px; }
            h2 { margin: 0 0 2px; font-size: 16px; text-align: center; }
            .biz { text-align: center; font-size: 11px; color: #444; margin-bottom: 8px; }
            .meta { text-align: center; color: #555; font-size: 11px; margin-bottom: 10px; }
            hr { border: none; border-top: 1px dashed #999; margin: 8px 0; }
            table { width: 100%; border-collapse: collapse; }
            .totals td { padding: 2px 0; }
            .grand { font-size: 15px; font-weight: 800; }
            .footer { text-align: center; margin-top: 14px; font-size: 11px; color: #666; }
          </style>
        </head>
        <body>
          <h2>${bizName}</h2>
          <div class="biz">
            ${bizAddr ? `${bizAddr}<br/>` : ""}
            ${bizPhone ? `Tel: ${bizPhone}<br/>` : ""}
            ${hasGst && bizGst ? `GSTIN: ${bizGst}` : ""}
          </div>
          <hr/>
          <div class="meta">
            <strong>${hasGst ? "TAX INVOICE" : "INVOICE"}</strong><br/>
            ${inv.invoiceNumber} · ${new Date(inv.createdAt).toLocaleString()}<br/>
            Customer: ${inv.customer?.name || "Walk-in Customer"}<br/>
            Payment: ${inv.paymentMethod || "Cash"} (${inv.status || "Paid"})
          </div>
          <hr/>
          <table>${rows}</table>
          <hr/>
          <table class="totals">
            <tr><td>Subtotal</td><td style="text-align:right;">₹${Number(inv.subTotal || 0).toFixed(2)}</td></tr>
            ${inv.discountAmount > 0 ? `<tr><td>Discount (${inv.discountPercent || 0}%)</td><td style="text-align:right;">-₹${Number(inv.discountAmount).toFixed(2)}</td></tr>` : ""}
            ${hasGst ? `<tr><td>GST</td><td style="text-align:right;">₹${Number(inv.gstTotal).toFixed(2)}</td></tr>` : ""}
            <tr class="grand"><td>Grand Total</td><td style="text-align:right;">₹${Number(inv.grandTotal || 0).toFixed(2)}</td></tr>
          </table>
          ${inv.notes ? `<hr/><div style="font-size:11px;color:#555;">Note: ${inv.notes}</div>` : ""}
          <hr/>
          <div class="footer">${settings?.receiptFooter || "Thank you for your business!"}${
      settings?.whiteLabel ? "" : '<div style="margin-top:4px;font-size:10px;color:#777;">Powered by SoftGenz</div>'
    }</div>
          ${useSilent ? "" : "<script>window.onload = function(){ window.print(); };</script>"}
        </body>
      </html>
    `;
    if (useSilent) {
      await window.electronAPI.silentPrintHtml({ html: receiptHtml, silent: true });
      return;
    }
    const win = window.open("", "_blank", "width=420,height=680");
    if (!win) {
      toast.show("error", "Please allow popups to print receipt");
      return;
    }
    win.document.write(receiptHtml);
    win.document.close();
  };

  const downloadInvoicePDF = async (id) => {
    try {
      const res = await api.get(`/invoices/${id}/pdf`, { responseType: "blob" });
      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank");
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      toast.show("error", "Failed to open invoice PDF");
    }
  };

  const customerOptions = useMemo(
    () => [
      { value: "walk-in", label: "Walk-in Customer (Default)" },
      ...customers.map((c) => ({
        value: c._id,
        label: c.phone ? `${c.name} (${c.phone})` : c.name,
      })),
    ],
    [customers]
  );

  return (
    <div className="flex flex-col lg:h-[calc(100vh-6.75rem)] gap-3">
      {/* COMPACT TOP ACTION BAR */}
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <Link
          to="/invoices"
          className="inline-flex items-center text-xs font-semibold text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={14} className="mr-1.5" /> All Invoices
        </Link>

        <div className="flex items-center gap-2">
          {!isOnline && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-red-500/15 border border-red-500/25 text-red-400 text-xs font-bold">
              <WifiOff size={13} /> Offline Mode
            </span>
          )}
          {offlineQueue.length > 0 && (
            <button
              type="button"
              onClick={syncOfflineBills}
              disabled={!isOnline || syncing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 text-xs font-bold"
            >
              <RefreshCw size={13} className={syncing ? "animate-spin" : ""} />
              Sync Offline ({offlineQueue.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => setHeldOpen((o) => !o)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
              heldBills.length > 0
                ? "bg-amber-400/15 border-amber-400/35 text-amber-400 hover:bg-amber-400/20"
                : "bg-[#121216] border-white/10 text-zinc-400 hover:text-white"
            }`}
          >
            <Clock size={13} />
            Held ({heldBills.length})
          </button>
          <button
            type="button"
            onClick={holdCurrentBill}
            disabled={items.length === 0}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
              items.length === 0
                ? "bg-white/[0.02] border-white/5 text-zinc-600 cursor-not-allowed"
                : "bg-[#121216] border-white/15 text-zinc-200 hover:border-amber-400/40 hover:text-amber-400"
            }`}
          >
            <PauseCircle size={13} /> Hold Bill
          </button>
        </div>
      </div>

      {/* HELD BILLS QUEUE DRAWER/BAR */}
      {heldOpen && (
        <div className="pro-card p-4 space-y-3 border-amber-400/25">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Parked / Waiting Customers ({heldBills.length})
            </h3>
            <button
              type="button"
              onClick={() => setHeldOpen(false)}
              className="text-xs text-zinc-400 hover:text-white"
            >
              Close
            </button>
          </div>
          {heldBills.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {heldBills.map((bill) => (
                <div
                  key={bill.id}
                  className="p-3.5 rounded-xl bg-[#09090b] border border-white/10 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{bill.label}</p>
                      <p className="text-[11px] text-zinc-500 font-mono-num">
                        {bill.items.reduce((s, i) => s + i.qty, 0)} items · Held at {bill.heldAt}
                      </p>
                    </div>
                    <span className="text-sm font-extrabold text-amber-400 font-mono-num shrink-0">
                      ₹{Number(bill.grandTotal || 0).toFixed(0)}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => resumeHeldBill(bill)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-bold transition-colors"
                    >
                      <Play size={12} fill="currentColor" /> Resume
                    </button>
                    <button
                      type="button"
                      onClick={() => discardHeldBill(bill.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-semibold"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-zinc-500">
              No held bills. Click &ldquo;Hold Current Bill&rdquo; to park a customer&apos;s cart while serving someone else.
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0">
        {/* LEFT 7 COLS: SCANNER + SCROLLABLE PRODUCT GRID */}
        <div className="lg:col-span-7 flex flex-col gap-3 min-h-0">
          {/* BARCODE SCANNER BAR */}
          <div className="pro-card p-3 shrink-0">
            <form onSubmit={handleBarcodeSubmit} className="flex gap-2">
              <div className="relative flex-1 min-w-0">
                <Barcode size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-400" />
                <input
                  ref={barcodeRef}
                  type="text"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  placeholder="Scan barcode or enter SKU (F2)..."
                  className="input w-full !pl-9 !py-2 font-mono-num text-sm"
                  autoFocus
                />
              </div>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold transition-colors shrink-0"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => setCameraOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400/10 hover:bg-amber-400/20 text-amber-400 border border-amber-400/25 text-xs font-bold transition-colors shrink-0"
              >
                <Camera size={15} />
                <span className="hidden sm:inline">Camera</span>
              </button>
            </form>
          </div>

          {/* QUICK-TAP PRODUCT CATALOG */}
          <div className="pro-card p-3.5 flex flex-col gap-3 flex-1 min-h-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0">
              <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
                Products ({filteredProducts.length})
              </h3>
              <div className="relative w-full sm:w-56">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  placeholder="Filter products..."
                  className="input w-full !pl-8 !py-1.5 text-xs"
                />
              </div>
            </div>

            {categories.length > 2 && (
              <div className="flex gap-1.5 overflow-x-auto pb-1 shrink-0">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border transition-all ${
                      selectedCategory === cat
                        ? "bg-amber-400 text-zinc-950 border-amber-400"
                        : "bg-[#09090b] text-zinc-400 border-white/[0.08] hover:text-white"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}

            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 flex-1 min-h-0 overflow-y-auto pr-1 content-start">
                {filteredProducts.map((p) => {
                  const inCart = items.find((i) => i.productId === p._id);
                  const out = p.stock <= 0;
                  return (
                    <button
                      key={p._id}
                      type="button"
                      disabled={out}
                      onClick={() => addProductToCart(p)}
                      className={`text-left p-3 rounded-xl border transition-all relative ${
                        out
                          ? "bg-white/[0.01] border-white/5 opacity-45 cursor-not-allowed"
                          : inCart
                          ? "bg-amber-400/10 border-amber-400/40 hover:bg-amber-400/15"
                          : "bg-[#09090b] border-white/[0.08] hover:border-amber-400/40 hover:bg-white/[0.03]"
                      }`}
                    >
                      {inCart && (
                        <span className="absolute top-2 right-2 h-5 min-w-[20px] px-1.5 rounded-full bg-amber-400 text-zinc-950 text-[11px] font-extrabold flex items-center justify-center font-mono-num">
                          {inCart.qty}
                        </span>
                      )}
                      <p className="text-sm font-bold text-white truncate pr-6">{p.name}</p>
                      <p className="text-xs font-bold text-amber-400 font-mono-num mt-0.5">
                        ₹{p.price.toLocaleString()}
                      </p>
                      <div className="flex items-center justify-between mt-1.5 text-[10px] text-zinc-500 font-mono-num">
                        <span>{p.gstPercent > 0 ? `GST ${p.gstPercent}%` : p.unit || "pcs"}</span>
                        <span className={p.stock <= (p.lowStockThreshold ?? 10) ? "text-red-400 font-semibold" : ""}>
                          Stock: {p.stock}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="py-10 text-center text-sm text-zinc-500">
                No matching products found.
              </div>
            )}
          </div>
        </div>

        {/* RIGHT 5 COLS: FIXED-HEIGHT POS CHECKOUT PANEL (NO SCROLL NEEDED TO PRINT) */}
        <div className="lg:col-span-5 pro-card p-3.5 flex flex-col gap-3 min-h-0 h-full">
          {/* COMPACT CUSTOMER SELECTOR */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex-1 min-w-0">
              <Dropdown
                variant="table"
                placeholder="Select customer..."
                value={customerId}
                onChange={setCustomerId}
                options={customerOptions}
              />
            </div>
            <button
              type="button"
              onClick={() => setCustModalOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 h-9 rounded-lg bg-amber-400/10 hover:bg-amber-400/20 text-amber-400 border border-amber-400/25 text-xs font-bold shrink-0"
              title="Quick Add Customer"
            >
              <UserPlus size={14} />
              <span className="hidden sm:inline">New</span>
            </button>
          </div>

          {/* SCROLLABLE CART ITEMS */}
          <div className="flex items-center justify-between border-b border-white/[0.07] pb-2 shrink-0">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
              <ShoppingBag size={14} className="text-amber-400" />
              Current Bill
            </h3>
            <span className="text-xs font-semibold text-zinc-400 font-mono-num">
              {items.reduce((s, r) => s + r.qty, 0)} items
            </span>
          </div>

          <div className="flex-1 min-h-[120px] overflow-y-auto pr-1 space-y-2">
            {items.length > 0 ? (
              items.map((r, i) => (
                <div
                  key={r.productId || i}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#09090b] border border-white/[0.07]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-white truncate">{r.name}</p>
                    <p className="text-[10px] text-zinc-500 font-mono-num">
                      ₹{r.price}{r.gst > 0 ? ` + ${r.gst}% GST` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateQty(i, -1)}
                      className="h-6 w-6 rounded-md bg-white/5 hover:bg-white/10 text-zinc-300 flex items-center justify-center"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="w-6 text-center text-xs font-bold text-white font-mono-num">
                      {r.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(i, 1)}
                      className="h-6 w-6 rounded-md bg-white/5 hover:bg-white/10 text-zinc-300 flex items-center justify-center"
                    >
                      <Plus size={12} />
                    </button>
                  </div>

                  <div className="text-right shrink-0 w-16">
                    <p className="text-xs font-bold text-white font-mono-num">
                      ₹{r.total.toLocaleString()}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeRow(i)}
                    className="p-1 rounded-md text-zinc-500 hover:text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))
            ) : (
              <div className="h-full min-h-[110px] flex items-center justify-center text-center text-xs text-zinc-500 border border-dashed border-white/10 rounded-xl px-4">
                Scan a barcode or tap any product to start billing
              </div>
            )}
          </div>

          {/* PINNED CHECKOUT FOOTER - ALWAYS VISIBLE */}
          <div className="shrink-0 border-t border-white/[0.08] pt-2.5 space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>
                Sub: <strong className="text-zinc-200 font-mono-num">₹{totals.sub.toLocaleString()}</strong>
                {totals.gst > 0 && (
                  <> · GST: <strong className="text-zinc-200 font-mono-num">₹{totals.gst.toFixed(0)}</strong></>
                )}
              </span>
              <div className="flex items-center gap-1.5">
                <span>Disc%</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                  className="w-12 bg-[#09090b] border border-white/10 rounded-md px-1.5 py-0.5 text-right text-xs text-white font-mono-num focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-white">Grand Total</span>
              <span className="font-extrabold text-xl text-amber-400 font-mono-num">
                ₹{totals.grand.toFixed(2)}
              </span>
            </div>

            <div className="grid grid-cols-6 gap-1.5">
              {["Cash", "UPI", "Card", "Credit"].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPaymentMethod(m)}
                  className={`py-1.5 rounded-lg text-[11px] font-bold border transition-all ${
                    paymentMethod === m
                      ? "bg-amber-400/15 text-amber-400 border-amber-400/40"
                      : "bg-[#09090b] border-white/10 text-zinc-400 hover:text-white"
                  }`}
                >
                  {m}
                </button>
              ))}
              {["Paid", "Pending"].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(s)}
                  className={`py-1.5 rounded-lg text-[11px] font-bold border transition-all ${
                    status === s
                      ? "bg-white text-zinc-950 border-white"
                      : "bg-[#09090b] border-white/10 text-zinc-400 hover:text-white"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {paymentMethod === "Cash" && status === "Paid" ? (
                <>
                  <input
                    type="number"
                    placeholder="Cash ₹"
                    value={cashTendered}
                    onChange={(e) => setCashTendered(e.target.value)}
                    className="input !py-1.5 !px-2.5 text-xs font-mono-num"
                  />
                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[#09090b] border border-white/10 text-xs">
                    <span className="text-zinc-500">Change</span>
                    <span className="font-bold text-emerald-400 font-mono-num">
                      ₹{totals.change.toFixed(0)}
                    </span>
                  </div>
                </>
              ) : status === "Pending" ? (
                <input
                  type="number"
                  placeholder="Advance Paid ₹"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  className="input !py-1.5 !px-2.5 text-xs font-mono-num"
                />
              ) : null}
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Note (optional)..."
                className={`input !py-1.5 !px-2.5 text-xs ${
                  (paymentMethod === "Cash" && status === "Paid") || status === "Pending"
                    ? "col-span-2"
                    : "col-span-2"
                }`}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-0.5">
              <button
                type="button"
                onClick={holdCurrentBill}
                disabled={items.length === 0}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 font-bold text-xs border transition-all ${
                  items.length === 0
                    ? "bg-white/[0.02] border-white/5 text-zinc-600 cursor-not-allowed"
                    : "bg-[#09090b] border-white/15 text-zinc-200 hover:border-amber-400/40 hover:text-amber-400"
                }`}
              >
                <PauseCircle size={14} /> Hold
              </button>
              <button
                onClick={saveInvoice}
                disabled={saving || items.length === 0}
                className={`col-span-2 inline-flex items-center justify-center gap-2 rounded-xl py-2.5 font-extrabold text-sm transition-all ${
                  saving || items.length === 0
                    ? "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                    : "bg-amber-400 hover:bg-amber-300 text-zinc-950"
                }`}
              >
                <Printer size={16} />
                {saving ? "Processing..." : "Complete & Print"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* CAMERA BARCODE MODAL */}
      <BarcodeScannerModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onDetected={(code) => addScannedProduct(code)}
      />

      {/* QUICK ADD CUSTOMER MODAL */}
      {custModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-[#121216] border border-white/10 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-white">Quick Add Customer</h3>
              <button
                onClick={() => setCustModalOpen(false)}
                className="p-1.5 rounded-lg bg-white/5 text-zinc-400 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCreateCustomer} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  Name *
                </label>
                <input
                  value={newCust.name}
                  onChange={(e) => setNewCust({ ...newCust, name: e.target.value })}
                  placeholder="Customer name"
                  className="input w-full"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  Phone *
                </label>
                <input
                  value={newCust.phone}
                  onChange={(e) => setNewCust({ ...newCust, phone: e.target.value })}
                  placeholder="+91 9876543210"
                  className="input w-full font-mono-num"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  GST Number (Optional)
                </label>
                <input
                  value={newCust.gstNumber}
                  onChange={(e) => setNewCust({ ...newCust, gstNumber: e.target.value })}
                  placeholder="GSTIN"
                  className="input w-full font-mono-num"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCustModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-zinc-400 hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingCust}
                  className="px-4 py-2 rounded-xl text-sm font-bold bg-amber-400 hover:bg-amber-300 text-zinc-950"
                >
                  {creatingCust ? "Saving..." : "Save & Select"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* COMPLETED INVOICE / PRINT RECEIPT MODAL */}
      {createdInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-[#121216] border border-white/10 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
                  <CheckCircle2 size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Bill Completed</h3>
                  <p className="text-xs text-zinc-400 font-mono-num">
                    {createdInvoice.invoiceNumber}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setCreatedInvoice(null);
                  barcodeRef.current?.focus();
                }}
                className="p-1.5 rounded-lg bg-white/5 text-zinc-400 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="bg-[#09090b] border border-white/10 rounded-xl p-4 mb-5 space-y-2 text-sm">
              <div className="flex justify-between text-zinc-400">
                <span>Customer</span>
                <span className="text-white font-semibold">
                  {createdInvoice.customer?.name || "Walk-in Customer"}
                </span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Items</span>
                <span className="text-zinc-200 font-mono-num">
                  {(createdInvoice.items || []).reduce((s, i) => s + i.quantity, 0)}
                </span>
              </div>
              <div className="flex justify-between text-white font-extrabold text-lg pt-2 border-t border-white/10">
                <span>Total Paid</span>
                <span className="text-amber-400 font-mono-num">
                  ₹{createdInvoice.grandTotal?.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-3">
              <button
                type="button"
                onClick={() => printReceipt(createdInvoice)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold text-xs transition-colors"
              >
                <Printer size={15} /> Print
              </button>
              <button
                type="button"
                onClick={() => downloadInvoicePDF(createdInvoice._id)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs transition-colors"
              >
                <FileDown size={15} /> PDF
              </button>
              <button
                type="button"
                onClick={() => shareWhatsApp(createdInvoice)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/25 font-semibold text-xs transition-colors"
              >
                <MessageCircle size={15} /> WhatsApp
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCreatedInvoice(null);
                  barcodeRef.current?.focus();
                }}
                className="py-2 rounded-xl text-xs font-semibold text-zinc-300 bg-white/5 hover:bg-white/10"
              >
                + New Bill
              </button>
              <button
                type="button"
                onClick={() => navigate("/invoices")}
                className="py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white"
              >
                Go to Invoices
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
