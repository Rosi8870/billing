import { useEffect, useRef, useState } from "react";
import api from "../api/axios";
import {
  Edit2,
  Trash2,
  PackageSearch,
  AlertCircle,
  Plus,
  Search,
  Download,
  Upload,
  Barcode,
  Wand2,
  Camera,
  Printer,
} from "lucide-react";
import { useToast } from "../components/ui/toastContext";
import BarcodeScannerModal from "../components/BarcodeScannerModal";
import Dropdown from "../components/ui/Dropdown";

export default function Products() {
  const [products, setProducts] = useState([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [allCategories, setAllCategories] = useState(["All"]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const csvImportRef = useRef(null);
  const [form, setForm] = useState({
    name: "",
    barcode: "",
    category: "General",
    unit: "pcs",
    expiryDate: "",
    costPrice: "",
    price: "",
    gstPercent: "",
    stock: "",
    lowStockThreshold: "10",
  });
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const toast = useToast();

  const loadProducts = async (targetPage = page) => {
    try {
      const params = new URLSearchParams({
        page: String(targetPage),
        limit: "25",
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(selectedCategory !== "All" ? { category: selectedCategory } : {}),
      });
      const res = await api.get(`/products?${params.toString()}`);
      if (Array.isArray(res.data)) {
        setProducts(res.data);
        setTotalProducts(res.data.length);
        setTotalPages(1);
      } else {
        setProducts(res.data.items || []);
        setTotalProducts(res.data.total || 0);
        setTotalPages(res.data.totalPages || 1);
      }
    } catch {
      toast.show("error", "Failed to load products");
    }
  };

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({
      page: String(page),
      limit: "25",
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(selectedCategory !== "All" ? { category: selectedCategory } : {}),
    });
    api
      .get(`/products?${params.toString()}`)
      .then((res) => {
        if (cancelled) return;
        if (Array.isArray(res.data)) {
          setProducts(res.data);
          setTotalProducts(res.data.length);
          setTotalPages(1);
        } else {
          const items = res.data.items || [];
          setProducts(items);
          setTotalProducts(res.data.total || 0);
          setTotalPages(res.data.totalPages || 1);
          setAllCategories((prev) => {
            const merged = new Set([...prev, ...items.map((p) => p.category || "General")]);
            return ["All", ...Array.from(merged).filter((c) => c !== "All").sort()];
          });
        }
      })
      .catch(() => {
        if (!cancelled) toast.show("error", "Failed to load products");
      });
    return () => {
      cancelled = true;
    };
  }, [toast, page, search, selectedCategory]);

  const addProduct = async () => {
    if (!form.name || !form.price) return;
    setLoading(true);
    try {
      const payload = {
        name: form.name,
        barcode: form.barcode.trim(),
        category: form.category.trim() || "General",
        unit: form.unit || "pcs",
        expiryDate: form.expiryDate || null,
        costPrice: Number(form.costPrice || 0),
        price: Number(form.price),
        gstPercent: Number(form.gstPercent || 0),
        stock: Number(form.stock || 0),
        lowStockThreshold: Number(form.lowStockThreshold || 10),
      };

      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
        setEditingId(null);
        toast.show("success", "Product updated");
      } else {
        await api.post("/products", payload);
        toast.show("success", "Product added");
      }

      setForm({
        name: "",
        barcode: "",
        category: "General",
        unit: "pcs",
        expiryDate: "",
        costPrice: "",
        price: "",
        gstPercent: "",
        stock: "",
        lowStockThreshold: "10",
      });
      loadProducts();
    } catch (err) {
      toast.show("error", err.response?.data?.msg || "Failed to save product");
    } finally {
      setLoading(false);
    }
  };

  const editProduct = (p) => {
    setEditingId(p._id);
    setForm({
      name: p.name,
      barcode: p.barcode || "",
      category: p.category || "General",
      unit: p.unit || "pcs",
      expiryDate: p.expiryDate ? new Date(p.expiryDate).toISOString().slice(0, 10) : "",
      costPrice: p.costPrice ?? "",
      price: p.price,
      gstPercent: p.gstPercent,
      stock: p.stock,
      lowStockThreshold: p.lowStockThreshold ?? 10,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const printBarcodeLabels = () => {
    const withCodes = products.filter((p) => p.barcode);
    if (withCodes.length === 0) {
      toast.show("info", "No products have barcodes yet. Add or auto-generate barcodes first.");
      return;
    }
    const win = window.open("", "_blank", "width=800,height=600");
    if (!win) {
      toast.show("error", "Allow popups to print barcode labels");
      return;
    }
    const labelsHtml = withCodes
      .map(
        (p) => `
      <div class="label">
        <div class="name">${p.name}</div>
        <div class="code">*${p.barcode}*</div>
        <div class="digits">${p.barcode}</div>
        <div class="price">MRP: ₹${p.price}</div>
      </div>`
      )
      .join("");
    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Barcode Labels</title>
          <style>
            body { font-family: sans-serif; padding: 16px; }
            .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
            .label { border: 1px dashed #999; padding: 10px; text-align: center; border-radius: 6px; page-break-inside: avoid; }
            .name { font-weight: 700; font-size: 13px; margin-bottom: 4px; }
            .code { font-family: "Libre Barcode 39", ui-monospace, monospace; font-size: 28px; letter-spacing: 2px; }
            .digits { font-family: monospace; font-size: 11px; color: #444; }
            .price { font-weight: 700; font-size: 12px; margin-top: 4px; }
          </style>
          <link href="https://fonts.googleapis.com/css2?family=Libre+Barcode+39&display=swap" rel="stylesheet">
        </head>
        <body>
          <div class="grid">${labelsHtml}</div>
          <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 400); };</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const generateBarcode = () => {
    const code = "890" + String(Date.now()).slice(-9) + Math.floor(Math.random() * 10);
    setForm((prev) => ({ ...prev, barcode: code }));
  };

  const confirmDelete = (p) => {
    setProductToDelete(p);
    setDeleteModalOpen(true);
  };

  const deleteProduct = async () => {
    if (!productToDelete) return;
    try {
      await api.delete(`/products/${productToDelete._id}`);
      setDeleteModalOpen(false);
      setProductToDelete(null);
      toast.show("success", "Product deleted");
      loadProducts();
    } catch {
      toast.show("error", "Failed to delete product");
    }
  };

  const escapeCSV = (val) => {
    const str = String(val ?? "");
    const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
    return `"${safe.replace(/"/g, '""')}"`;
  };

  const exportCSV = () => {
    const csv = [
      ["Name", "Barcode", "Price", "GST", "Stock"].join(","),
      ...products.map((p) =>
        [p.name, p.barcode || "", p.price, p.gstPercent, p.stock].map(escapeCSV).join(",")
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "products.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCSV = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      if (lines.length < 2) {
        toast.show("error", "CSV must include a header row and at least one product");
        return;
      }
      const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, "").toLowerCase());
      const items = lines.slice(1).map((line) => {
        const cols = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
        const row = {};
        headers.forEach((h, i) => {
          row[h] = cols[i] ?? "";
        });
        return {
          name: row.name || row.product || row["product name"] || "",
          barcode: row.barcode || row.sku || "",
          category: row.category || "General",
          unit: row.unit || "pcs",
          costPrice: Number(row.costprice || row.cost || 0),
          price: Number(row.price || row.sellprice || row.mrp || 0),
          gstPercent: Number(row.gstpercent || row.gst || 0),
          stock: Number(row.stock || row.qty || 0),
          lowStockThreshold: Number(row.lowstockthreshold || row.lowstock || 10),
          expiryDate: row.expirydate || row.expiry || "",
        };
      });
      const res = await api.post("/products/bulk", { items });
      toast.show("success", `Imported ${res.data.created} products (${res.data.skipped} skipped)`);
      loadProducts(1);
    } catch (err) {
      toast.show("error", err.response?.data?.msg || "Failed to import CSV");
    } finally {
      e.target.value = "";
    }
  };

  const categories = allCategories;
  const filteredProducts = products;

  return (
    <div className="space-y-6 relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-zinc-400 text-sm">Manage inventory, barcodes, cost price &amp; GST rates</p>
        <div className="flex gap-2">
          <button
            onClick={printBarcodeLabels}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#121216] border border-white/10 hover:border-amber-400/40 text-amber-400 rounded-xl transition-all text-xs font-bold"
          >
            <Printer size={15} /> Print Labels
          </button>
          <input
            ref={csvImportRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleImportCSV}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => csvImportRef.current?.click()}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#121216] border border-white/10 hover:border-white/20 text-zinc-200 rounded-xl transition-all text-xs font-bold"
          >
            <Upload size={15} /> Import CSV
          </button>
          <button
            onClick={exportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#121216] border border-white/10 hover:border-white/20 text-zinc-200 rounded-xl transition-all text-xs font-bold"
          >
            <Download size={15} /> Export CSV
          </button>
        </div>
      </div>

      {/* Add/Edit Product Card */}
      <div className="pro-card p-6">
        <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
          {editingId ? (
            <Edit2 size={17} className="text-amber-400" />
          ) : (
            <Plus size={17} className="text-amber-400" />
          )}
          {editingId ? "Edit Product" : "Add New Product"}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Product Name
            </label>
            <input
              placeholder="e.g. Mineral Water"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input w-full"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Barcode / SKU
            </label>
            <div className="flex gap-1.5">
              <div className="relative flex-1 min-w-0">
                <Barcode size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  placeholder="Scan or type"
                  value={form.barcode}
                  onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                  className="input w-full !pl-8 font-mono-num text-sm"
                />
              </div>
              <button
                type="button"
                onClick={() => setCameraOpen(true)}
                title="Scan barcode with camera"
                className="px-2.5 rounded-xl border border-amber-400/25 bg-amber-400/10 hover:bg-amber-400/20 text-amber-400 transition-colors"
              >
                <Camera size={15} />
              </button>
              <button
                type="button"
                onClick={generateBarcode}
                title="Auto-generate barcode"
                className="px-2.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-zinc-300 transition-colors"
              >
                <Wand2 size={15} />
              </button>
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Category
            </label>
            <input
              placeholder="General"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="input w-full"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Unit
            </label>
            <Dropdown
              value={form.unit}
              onChange={(val) => setForm({ ...form, unit: val })}
              options={["pcs", "kg", "g", "L", "ml", "box", "pack"].map((u) => ({
                value: u,
                label: u,
              }))}
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Cost Price (₹)
            </label>
            <input
              placeholder="0.00"
              type="number"
              value={form.costPrice}
              onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
              className="input w-full font-mono-num"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Sell Price (₹)
            </label>
            <input
              placeholder="0.00"
              type="number"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="input w-full font-mono-num"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              GST %
            </label>
            <input
              placeholder="0"
              type="number"
              value={form.gstPercent}
              onChange={(e) => setForm({ ...form, gstPercent: e.target.value })}
              className="input w-full font-mono-num"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Stock
            </label>
            <input
              placeholder="100"
              type="number"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              className="input w-full font-mono-num"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Low Stock Alert
            </label>
            <input
              placeholder="10"
              type="number"
              value={form.lowStockThreshold}
              onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
              className="input w-full font-mono-num"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Expiry Date
            </label>
            <input
              type="date"
              value={form.expiryDate}
              onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
              className="input w-full font-mono-num text-sm"
            />
          </div>
        </div>
        <div className="mt-5 flex items-center gap-3">
          <button
            onClick={addProduct}
            disabled={loading || !form.name || !form.price}
            className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 font-bold text-sm transition-all ${
              loading || !form.name || !form.price
                ? "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                : "bg-amber-400 hover:bg-amber-300 text-zinc-950"
            }`}
          >
            {loading ? "Saving..." : editingId ? "Update Product" : "Save Product"}
          </button>
          {editingId && (
              <button
              onClick={() => {
                setEditingId(null);
                setForm({
                  name: "",
                  barcode: "",
                  category: "General",
                  unit: "pcs",
                  expiryDate: "",
                  costPrice: "",
                  price: "",
                  gstPercent: "",
                  stock: "",
                  lowStockThreshold: "10",
                });
              }}
              className="inline-flex items-center rounded-xl px-5 py-2.5 font-semibold text-sm text-zinc-400 hover:bg-white/5 transition-all"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* Products Table */}
      <div className="pro-card overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.07] bg-white/[0.02] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
              Inventory ({totalProducts})
            </h3>
            <div className="relative w-full sm:w-64">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search products or barcode..."
                className="input w-full !pl-9 !py-2 text-sm"
              />
            </div>
          </div>
          {categories.length > 2 && (
            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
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
        </div>
        {filteredProducts.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-white/[0.02] border-b border-white/[0.07] text-zinc-500 text-[11px] uppercase tracking-wider font-bold">
                <tr>
                  <th className="px-6 py-3.5">Name</th>
                  <th className="px-6 py-3.5">Barcode</th>
                  <th className="px-6 py-3.5">Expiry</th>
                  <th className="px-6 py-3.5">Price</th>
                  <th className="px-6 py-3.5">GST</th>
                  <th className="px-6 py-3.5">Stock</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {filteredProducts.map((p) => (
                  <tr key={p._id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4 font-semibold text-white">{p.name}</td>
                    <td className="px-6 py-4 text-zinc-400 font-mono-num text-xs">
                      {p.barcode ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/5 text-zinc-300 border border-white/10">
                          {p.barcode}
                        </span>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs font-mono-num">
                      {p.expiryDate ? (
                        (() => {
                          const exp = new Date(p.expiryDate).getTime();
                          const diffDays = Math.ceil((exp - Date.now()) / (24 * 60 * 60 * 1000));
                          const badgeClass =
                            diffDays <= 0
                              ? "bg-red-500/15 text-red-400 border-red-500/25"
                              : diffDays <= 30
                              ? "bg-amber-400/15 text-amber-400 border-amber-400/25"
                              : "bg-white/5 text-zinc-300 border-white/10";
                          return (
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-md border ${badgeClass}`}>
                              {new Date(p.expiryDate).toLocaleDateString()}
                            </span>
                          );
                        })()
                      ) : (
                        <span className="text-zinc-600">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-amber-400 font-bold font-mono-num">
                      ₹{p.price.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-zinc-400 font-mono-num">{p.gstPercent}%</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold border font-mono-num ${
                          p.stock > (p.lowStockThreshold ?? 10)
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                            : "bg-red-500/10 text-red-400 border-red-500/20"
                        }`}
                      >
                        {p.stock} {p.unit || "pcs"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => editProduct(p)}
                          className="p-2 rounded-lg bg-white/5 text-zinc-300 hover:bg-white/10 hover:text-white transition-colors"
                          title="Edit"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          onClick={() => confirmDelete(p)}
                          className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-4">
              <PackageSearch size={28} className="text-zinc-500" />
            </div>
            <h3 className="text-base font-bold text-white mb-1">No products found</h3>
            <p className="text-zinc-500 text-sm max-w-sm">
              Add your first product above or adjust your search filter.
            </p>
          </div>
        )}

        {totalPages > 1 && (
          <div className="px-6 py-3.5 border-t border-white/[0.07] flex items-center justify-between text-xs text-zinc-400">
            <span className="font-mono-num">
              Page {page} of {totalPages} ({totalProducts} items)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-40 text-zinc-200 font-semibold"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-40 text-zinc-200 font-semibold"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-[#121216] border border-white/10 rounded-2xl w-full max-w-sm p-6 shadow-2xl">
            <div className="flex items-center gap-3.5 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-500/15 flex items-center justify-center shrink-0">
                <AlertCircle size={20} className="text-red-400" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Delete Product</h3>
                <p className="text-xs text-zinc-400">This action cannot be undone.</p>
              </div>
            </div>
            <div className="bg-[#09090b] rounded-xl p-3 mb-5 border border-white/10">
              <p className="text-sm font-semibold text-white truncate">
                {productToDelete?.name}
              </p>
            </div>
            <div className="flex gap-2.5 justify-end">
              <button
                onClick={() => setDeleteModalOpen(false)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-zinc-400 hover:bg-white/5 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={deleteProduct}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-red-600 hover:bg-red-700 text-white transition-all"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <BarcodeScannerModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onDetected={(code) => {
          setForm((prev) => ({ ...prev, barcode: code }));
          toast.show("success", `Scanned barcode: ${code}`);
        }}
      />
    </div>
  );
}
