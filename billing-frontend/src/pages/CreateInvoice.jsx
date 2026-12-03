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
} from "lucide-react";
import { useToast } from "../components/ui/toastContext";

export default function CreateInvoice() {
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [customerId, setCustomerId] = useState("walk-in");
  const [status, setStatus] = useState("Paid");
  const [items, setItems] = useState([]);
  const [saving, setSaving] = useState(false);

  // POS Quick-Tap Product Search & Barcode Scanner
  const [productQuery, setProductQuery] = useState("");
  const [barcodeInput, setBarcodeInput] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const barcodeRef = useRef(null);

  // Quick-add customer modal
  const [custModalOpen, setCustModalOpen] = useState(false);
  const [newCust, setNewCust] = useState({ name: "", phone: "", gstNumber: "" });
  const [creatingCust, setCreatingCust] = useState(false);

  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([api.get("/customers"), api.get("/products")])
      .then(([custRes, prodRes]) => {
        setCustomers(custRes.data);
        setProducts(prodRes.data);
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

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    return q
      ? products.filter(
          (p) =>
            p.name?.toLowerCase().includes(q) ||
            p.barcode?.toLowerCase().includes(q)
        )
      : products;
  }, [products, productQuery]);

  const totals = useMemo(() => {
    const sub = items.reduce((s, r) => s + r.price * r.qty, 0);
    const gst = items.reduce((s, r) => s + (r.price * r.qty * r.gst) / 100, 0);
    return { sub, gst, grand: sub + gst };
  }, [items]);

  const saveInvoice = async () => {
    const validItems = items.filter((r) => r.productId && r.qty > 0);
    if (validItems.length === 0) {
      toast.show("error", "Tap or scan at least one product");
      return;
    }

    setSaving(true);
    try {
      await api.post("/invoices", {
        customerId: customerId || "walk-in",
        status,
        items: validItems.map((r) => ({
          productId: r.productId,
          quantity: r.qty,
        })),
      });
      toast.show("success", "Invoice generated successfully");
      setCustomerId("walk-in");
      setItems([]);
      navigate("/invoices");
    } catch (err) {
      toast.show("error", err.response?.data?.msg || "Failed to create invoice");
    } finally {
      setSaving(false);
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
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Link
            to="/invoices"
            className="inline-flex items-center text-xs font-semibold text-zinc-500 hover:text-white mb-1.5 transition-colors"
          >
            <ArrowLeft size={14} className="mr-1" /> Back to Invoices
          </Link>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">POS Terminal</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT 7 COLS: SCANNER + QUICK TAP PRODUCT CATALOG */}
        <div className="lg:col-span-7 space-y-5">
          {/* BARCODE SCANNER BAR */}
          <div className="pro-card p-4 sm:p-5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-2">
              Scan Barcode (USB Scanner or Camera)
            </label>
            <form onSubmit={handleBarcodeSubmit} className="flex gap-2">
              <div className="relative flex-1 min-w-0">
                <Barcode size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-400" />
                <input
                  ref={barcodeRef}
                  type="text"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  placeholder="Scan barcode or enter SKU..."
                  className="input w-full !pl-10 font-mono-num text-sm"
                  autoFocus
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition-colors shrink-0"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => setCameraOpen(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-amber-400/10 hover:bg-amber-400/20 text-amber-400 border border-amber-400/25 text-sm font-semibold transition-colors shrink-0"
              >
                <Camera size={17} />
                <span className="hidden sm:inline">Camera</span>
              </button>
            </form>
          </div>

          {/* QUICK-TAP PRODUCT CATALOG */}
          <div className="pro-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Tap Product to Add ({filteredProducts.length})
              </h3>
              <div className="relative w-full sm:w-56">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  placeholder="Filter products..."
                  className="input w-full !pl-8 !py-1.5 text-xs"
                />
              </div>
            </div>

            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[420px] overflow-y-auto pr-1">
                {filteredProducts.map((p) => {
                  const inCart = items.find((i) => i.productId === p._id);
                  const out = p.stock <= 0;
                  return (
                    <button
                      key={p._id}
                      type="button"
                      disabled={out}
                      onClick={() => addProductToCart(p)}
                      className={`text-left p-3.5 rounded-xl border transition-all relative ${
                        out
                          ? "bg-white/[0.01] border-white/5 opacity-45 cursor-not-allowed"
                          : inCart
                          ? "bg-amber-400/10 border-amber-400/40 hover:bg-amber-400/15"
                          : "bg-[#09090b] border-white/[0.08] hover:border-amber-400/40 hover:bg-white/[0.03]"
                      }`}
                    >
                      {inCart && (
                        <span className="absolute top-2.5 right-2.5 h-5 min-w-[20px] px-1.5 rounded-full bg-amber-400 text-zinc-950 text-[11px] font-extrabold flex items-center justify-center font-mono-num">
                          {inCart.qty}
                        </span>
                      )}
                      <p className="text-sm font-bold text-white truncate pr-6">{p.name}</p>
                      <p className="text-xs font-bold text-amber-400 font-mono-num mt-1">
                        ₹{p.price.toLocaleString()}
                      </p>
                      <div className="flex items-center justify-between mt-2 text-[10px] text-zinc-500 font-mono-num">
                        <span>GST {p.gstPercent || 0}%</span>
                        <span className={p.stock <= 5 ? "text-red-400 font-semibold" : ""}>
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

        {/* RIGHT 5 COLS: CUSTOMER + CART + CHECKOUT */}
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-24">
          {/* CUSTOMER */}
          <div className="pro-card p-5">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Customer
              </h3>
              <button
                type="button"
                onClick={() => setCustModalOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-bold text-amber-400 hover:text-amber-300"
              >
                <UserPlus size={13} /> Quick Add
              </button>
            </div>
            <Dropdown
              placeholder="Select customer..."
              value={customerId}
              onChange={setCustomerId}
              options={customerOptions}
            />
          </div>

          {/* CART & SUMMARY */}
          <div className="pro-card p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ShoppingBag size={17} className="text-amber-400" />
                Current Bill
              </h3>
              <span className="text-xs font-semibold text-zinc-400 font-mono-num">
                {items.reduce((s, r) => s + r.qty, 0)} items
              </span>
            </div>

            {items.length > 0 ? (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {items.map((r, i) => (
                  <div
                    key={r.productId || i}
                    className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#09090b] border border-white/[0.07]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-white truncate">{r.name}</p>
                      <p className="text-[11px] text-zinc-500 font-mono-num">
                        ₹{r.price} + {r.gst}% GST
                      </p>
                    </div>

                    {/* Qty Stepper */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateQty(i, -1)}
                        className="h-7 w-7 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 flex items-center justify-center"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="w-7 text-center text-sm font-bold text-white font-mono-num">
                        {r.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(i, 1)}
                        className="h-7 w-7 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 flex items-center justify-center"
                      >
                        <Plus size={13} />
                      </button>
                    </div>

                    <div className="text-right shrink-0 w-20">
                      <p className="text-sm font-bold text-white font-mono-num">
                        ₹{r.total.toLocaleString()}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeRow(i)}
                      className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-sm text-zinc-500 border border-dashed border-white/10 rounded-xl">
                Scan a barcode or tap any product to start billing
              </div>
            )}

            <div className="space-y-2 text-sm pt-2 border-t border-white/[0.07]">
              <div className="flex justify-between text-zinc-400">
                <span>Subtotal</span>
                <span className="font-semibold text-zinc-200 font-mono-num">
                  ₹{totals.sub.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>GST</span>
                <span className="font-semibold text-zinc-200 font-mono-num">
                  ₹{totals.gst.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-white/[0.07]">
                <span className="font-bold text-white">Grand Total</span>
                <span className="font-extrabold text-2xl text-amber-400 font-mono-num">
                  ₹{totals.grand.toLocaleString()}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-2">
                Payment Status
              </label>
              <div className="grid grid-cols-2 gap-2">
                {["Paid", "Pending"].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStatus(s)}
                    className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                      status === s
                        ? "bg-white text-zinc-950 border-white"
                        : "bg-[#09090b] border-white/10 text-zinc-400 hover:text-white"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={saveInvoice}
              disabled={saving || items.length === 0}
              className={`w-full rounded-xl py-3.5 font-extrabold text-sm transition-all ${
                saving || items.length === 0
                  ? "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                  : "bg-amber-400 hover:bg-amber-300 text-zinc-950"
              }`}
            >
              {saving ? "Generating..." : "Complete & Generate Invoice"}
            </button>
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
    </div>
  );
}
