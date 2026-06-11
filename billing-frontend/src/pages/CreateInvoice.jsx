import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import Input from "../components/ui/Input";
import Dropdown from "../components/ui/Dropdown";
import { Plus, Trash2, Receipt, Search, ArrowLeft } from "lucide-react";
import { useToast } from "../components/ui/Toast";
import { Link } from "react-router-dom";

export default function CreateInvoice() {
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [customerId, setCustomerId] = useState("");
  const [items, setItems] = useState([
    { productId: "", qty: 1, price: 0, gst: 0, total: 0 },
  ]);
  const [saving, setSaving] = useState(false);

  const toast = useToast();
  const navigate = useNavigate();

  /* ---------------- LOAD DATA ---------------- */
  useEffect(() => {
    api.get("/customers").then((r) => setCustomers(r.data));
    api.get("/products").then((r) => setProducts(r.data));
  }, []);

  /* ---------------- CALCULATIONS ---------------- */
  const recalcRow = (row) => {
    const p = products.find((x) => x._id === row.productId);
    if (!p) return { ...row, price: 0, gst: 0, total: 0 };

    const amount = p.price * row.qty;
    const gstAmt = (amount * (p.gstPercent || 0)) / 100;

    return {
      ...row,
      price: p.price,
      gst: p.gstPercent || 0,
      total: amount + gstAmt,
    };
  };

  const updateRow = (i, patch) => {
    setItems((prev) =>
      prev.map((r, idx) => (idx === i ? recalcRow({ ...r, ...patch }) : r))
    );
  };

  const addRow = () => {
    setItems((prev) => [
      ...prev,
      { productId: "", qty: 1, price: 0, gst: 0, total: 0 },
    ]);
  };

  const removeRow = (i) => {
    setItems((prev) => prev.filter((_, idx) => idx !== i));
  };

  const totals = useMemo(() => {
    const sub = items.reduce((s, r) => s + r.price * r.qty, 0);
    const gst = items.reduce(
      (s, r) => s + (r.price * r.qty * r.gst) / 100,
      0
    );
    return { sub, gst, grand: sub + gst };
  }, [items]);

  /* ---------------- SAVE ---------------- */
  const saveInvoice = async () => {
    if (!customerId) {
      toast.show("error", "Please select a customer");
      return;
    }
    
    // Check if any item has missing product
    const validItems = items.filter(r => r.productId && r.qty > 0);
    if (validItems.length === 0) {
      toast.show("error", "Please add at least one valid product");
      return;
    }

    setSaving(true);
    try {
      await api.post("/invoices", {
        customerId,
        items: validItems.map((r) => ({
          productId: r.productId,
          quantity: r.qty,
        })),
      });
      toast.show("success", "Invoice created successfully");
      setCustomerId("");
      setItems([{ productId: "", qty: 1, price: 0, gst: 0, total: 0 }]);
      navigate("/invoices");
    } catch {
      toast.show("error", "Failed to create invoice");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link to="/invoices" className="inline-flex items-center text-sm text-gray-400 hover:text-white mb-2 transition-colors">
             <ArrowLeft size={16} className="mr-1" /> Back to Invoices
          </Link>
          <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400">Create Invoice</h1>
          <p className="text-gray-400 text-sm mt-1">
            Professional billing & tax calculation
          </p>
        </div>
      </div>

      <div className="space-y-6">
        {/* CUSTOMER SECTION - Full Width or Top Section */}
        <div className="glass-card p-6">
          <h3 className="text-lg font-bold text-white mb-4">Customer Details</h3>
          <div className="max-w-xl">
            <Dropdown
              placeholder="Search or select customer..."
              value={customerId}
              onChange={setCustomerId}
              options={customers.map((c) => ({
                value: c._id,
                label: c.name,
              }))}
            />
          </div>
        </div>

        {/* ITEMS SECTION - Full Width */}
        <div className="glass-card overflow-hidden">
          {/* ITEMS HEADER */}
          <div className="flex justify-between items-center px-6 py-5 border-b border-white/5 bg-white/[0.02]">
            <h3 className="text-lg font-bold text-white">Line Items</h3>
            <button
              onClick={addRow}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold
              bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-all"
            >
              <Plus size={16} /> Add Row
            </button>
          </div>

          {/* ========== MOBILE VIEW ========== */}
          <div className="md:hidden p-4 space-y-4">
            {items.map((r, i) => (
              <div
                key={i}
                className="rounded-xl border border-white/10 bg-black/20 p-4 space-y-3 relative group"
              >
                {items.length > 1 && (
                  <button
                    onClick={() => removeRow(i)}
                    className="absolute -top-3 -right-3 p-2 bg-red-500 text-white rounded-full shadow-lg"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
                
                <Dropdown
                  placeholder="Select product"
                  value={r.productId}
                  onChange={(val) => updateRow(i, { productId: val })}
                  options={products.map((p) => ({
                    value: p._id,
                    label: p.name,
                  }))}
                />

                <div className="flex gap-3">
                  <input
                    type="number"
                    min="1"
                    value={r.qty}
                    onChange={(e) =>
                      updateRow(i, { qty: Number(e.target.value) })
                    }
                    className="w-20 bg-white/5 border border-white/10 rounded-xl px-2 py-2 text-white text-center focus:outline-none focus:border-blue-500/50 transition-colors [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <div className="flex-1 text-sm text-gray-300 flex items-center bg-black/40 px-3 rounded-xl border border-white/5">
                    ₹{r.price} · GST {r.gst}%
                  </div>
                </div>

                <div className="flex justify-between items-center bg-blue-500/10 p-3 rounded-xl border border-blue-500/20">
                  <span className="text-sm font-medium text-blue-300">Total Amount</span>
                  <span className="font-bold text-white text-lg">
                    ₹{r.total.toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* ========== DESKTOP TABLE ========== */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm table-fixed">
              <thead className="bg-white/[0.02] border-b border-white/10 text-gray-400 uppercase tracking-wider text-xs">
                <tr>
                  <th className="px-6 py-4 w-[40%] text-left font-semibold">Product/Service</th>
                  <th className="px-6 py-4 w-[12%] text-right font-semibold">Qty</th>
                  <th className="px-6 py-4 w-[15%] text-right font-semibold">Price (₹)</th>
                  <th className="px-6 py-4 w-[10%] text-right font-semibold">GST</th>
                  <th className="px-6 py-4 w-[18%] text-right font-semibold">Total</th>
                  <th className="px-4 py-4 w-[5%]"></th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/5">
                {items.map((r, i) => (
                  <tr key={i} className="hover:bg-white/[0.01] transition-colors group">
                    <td className="px-6 py-4">
                      <Dropdown
                        placeholder="Select product"
                        value={r.productId}
                        onChange={(val) =>
                          updateRow(i, { productId: val })
                        }
                        options={products.map((p) => ({
                          value: p._id,
                          label: p.name,
                        }))}
                      />
                    </td>

                    <td className="px-6 py-4 text-right">
                      <input
                        type="number"
                        min="1"
                        value={r.qty}
                        onChange={(e) =>
                          updateRow(i, { qty: Number(e.target.value) })
                        }
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-center focus:outline-none focus:border-blue-500/50 transition-colors [&::-webkit-inner-spin-button]:appearance-none"
                      />
                    </td>

                    <td className="px-6 py-4 text-right text-gray-300 font-medium">
                      {r.price ? `₹${r.price.toLocaleString()}` : '—'}
                    </td>

                    <td className="px-6 py-4 text-right text-gray-300">
                      {r.gst}%
                    </td>

                    <td className="px-6 py-4 text-right font-bold text-white text-base">
                      {r.total ? `₹${r.total.toLocaleString()}` : '—'}
                    </td>

                    <td className="px-4 py-4 text-center">
                      <button
                        onClick={() => removeRow(i)}
                        className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors opacity-0 group-hover:opacity-100"
                        disabled={items.length === 1}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {items.length === 0 && (
            <div className="text-center py-10">
               <p className="text-gray-400">No items added.</p>
            </div>
          )}
        </div>

        {/* BOTTOM SECTION - SUMMARY & ACTIONS */}
        <div className="flex flex-col md:flex-row justify-end items-start gap-6 mt-6">
          <div className="w-full md:w-96 glass-card p-6">
            <h3 className="text-lg font-bold text-white mb-6">Order Summary</h3>
            
            <div className="space-y-4 text-sm font-medium">
              <div className="flex justify-between text-gray-400">
                <span>Subtotal</span>
                <span className="text-gray-300">₹{totals.sub.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>GST Amount</span>
                <span className="text-gray-300">₹{totals.gst.toLocaleString()}</span>
              </div>
            </div>

            <div className="my-6 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />

            <div className="flex justify-between items-center text-white mb-8">
              <span className="font-bold text-lg text-gray-300">Grand Total</span>
              <span className="font-extrabold text-3xl text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">
                ₹{totals.grand.toLocaleString()}
              </span>
            </div>

            <button
              onClick={saveInvoice}
              disabled={saving}
              className={`w-full rounded-xl py-3.5 font-bold text-white shadow-lg transition-all
                ${saving 
                  ? "bg-white/10 text-gray-400 cursor-wait border border-white/5" 
                  : "bg-gradient-to-r from-blue-500 to-purple-600 hover:scale-[1.02] hover:shadow-blue-500/25"}`}
            >
              {saving ? "Processing..." : "Generate Invoice"}
            </button>
            <p className="text-xs text-center text-gray-500 mt-4">
              Generating this invoice will deduct stock and automatically calculate taxes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
