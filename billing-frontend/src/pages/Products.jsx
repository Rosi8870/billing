import { useEffect, useState } from "react";
import api from "../api/axios";
import { Edit2, Trash2, PackageSearch, AlertCircle, Plus } from "lucide-react";

export default function Products() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({
    name: "",
    price: "",
    gstPercent: "",
    stock: ""
  });
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  
  // Modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);

  const loadProducts = async () => {
    const res = await api.get("/products");
    setProducts(res.data);
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const addProduct = async () => {
    if (!form.name || !form.price) return;
    setLoading(true);
    
    const payload = {
      name: form.name,
      price: Number(form.price),
      gstPercent: Number(form.gstPercent || 0),
      stock: Number(form.stock || 0),
    };

    if (editingId) {
      await api.put(`/products/${editingId}`, payload);
      setEditingId(null);
    } else {
      await api.post("/products", payload);
    }
    
    setForm({ name: "", price: "", gstPercent: "", stock: "" });
    setLoading(false);
    loadProducts();
  };

  const editProduct = (p) => {
    setEditingId(p._id);
    setForm({
      name: p.name,
      price: p.price,
      gstPercent: p.gstPercent,
      stock: p.stock
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const confirmDelete = (p) => {
    setProductToDelete(p);
    setDeleteModalOpen(true);
  };

  const deleteProduct = async () => {
    if (!productToDelete) return;
    await api.delete(`/products/${productToDelete._id}`);
    setDeleteModalOpen(false);
    setProductToDelete(null);
    loadProducts();
  };

  const exportCSV = () => {
    const csv = [
      ["Name", "Price", "GST", "Stock"].join(","),
      ...products.map(p => [p.name, p.price, p.gstPercent, p.stock].join(","))
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "products.csv";
    a.click();
  };

  return (
    <div className="space-y-6 relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400">Products</h1>
          <p className="text-gray-400 text-sm mt-1">Manage inventory & pricing</p>
        </div>
        <button
          onClick={exportCSV}
          className="px-5 py-2.5 bg-white/5 border border-white/10 hover:bg-white/10 text-white rounded-xl transition-all duration-300 text-sm font-semibold shadow-lg hover:shadow-white/5"
        >
          Export CSV
        </button>
      </div>

      {/* Add/Edit Product Card */}
      <div className="glass-card p-6">
        <h3 className="text-lg font-bold text-white mb-5 flex items-center gap-2">
          {editingId ? <Edit2 size={18} className="text-blue-400" /> : <Plus size={18} className="text-emerald-400" />}
          {editingId ? "Edit Product" : "Add New Product"}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5 ml-1">Product Name</label>
            <input
              placeholder="e.g. Premium Plan"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input w-full"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5 ml-1">Price (₹)</label>
            <input
              placeholder="0.00"
              type="number"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="input w-full"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5 ml-1">GST %</label>
            <input
              placeholder="18"
              type="number"
              value={form.gstPercent}
              onChange={(e) => setForm({ ...form, gstPercent: e.target.value })}
              className="input w-full"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5 ml-1">Stock</label>
            <input
              placeholder="100"
              type="number"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              className="input w-full"
            />
          </div>
        </div>
        <div className="mt-6 flex items-center gap-3">
          <button
            onClick={addProduct}
            disabled={loading || !form.name || !form.price}
            className={`inline-flex items-center gap-2 rounded-xl px-6 py-2.5 font-bold text-white transition-all shadow-lg
              ${(loading || !form.name || !form.price) ? "bg-white/5 text-gray-500 cursor-not-allowed border border-white/5" : "bg-gradient-to-r from-blue-500 to-purple-600 hover:scale-[1.02] hover:shadow-blue-500/25"}`}
          >
            {loading ? "Saving..." : editingId ? "Update Product" : "Save Product"}
          </button>
          {editingId && (
            <button
              onClick={() => {
                setEditingId(null);
                setForm({ name: "", price: "", gstPercent: "", stock: "" });
              }}
              className="inline-flex items-center rounded-xl px-6 py-2.5 font-semibold text-gray-300 hover:bg-white/10 hover:text-white transition-all border border-transparent hover:border-white/10"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* Products Table */}
      <div className="glass-card overflow-hidden">
        {products.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-white/5 border-b border-white/10 text-gray-400 text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4 font-semibold">Name</th>
                  <th className="px-6 py-4 font-semibold">Price</th>
                  <th className="px-6 py-4 font-semibold">GST</th>
                  <th className="px-6 py-4 font-semibold">Stock</th>
                  <th className="px-6 py-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {products.map((p) => (
                  <tr
                    key={p._id}
                    className="hover:bg-white/[0.02] transition-colors group"
                  >
                    <td className="px-6 py-4 font-semibold text-white">
                      {p.name}
                    </td>
                    <td className="px-6 py-4 text-gray-300 font-medium">
                      ₹{p.price.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-gray-400">
                      {p.gstPercent}%
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-bold ring-1 ring-inset
                          ${p.stock > 10
                            ? "bg-emerald-500/10 text-emerald-400 ring-emerald-500/20"
                            : "bg-red-500/10 text-red-400 ring-red-500/20"}`}
                      >
                        {p.stock}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => editProduct(p)} className="p-2 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-colors" title="Edit">
                          <Edit2 size={16} />
                        </button>
                        <button onClick={() => confirmDelete(p)} className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors" title="Delete">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          /* Empty State */
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-4">
              <PackageSearch size={32} className="text-gray-500" />
            </div>
            <h3 className="text-lg font-bold text-white mb-1">No products found</h3>
            <p className="text-gray-400 text-sm max-w-sm">You haven't added any products yet. Create your first product above to get started.</p>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="glass-card w-full max-w-sm p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center shrink-0">
                <AlertCircle size={20} className="text-red-400" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Delete Product</h3>
                <p className="text-sm text-gray-400">This action cannot be undone.</p>
              </div>
            </div>
            <div className="bg-white/5 rounded-lg p-3 mb-6 border border-white/5">
              <p className="text-sm font-medium text-white truncate">{productToDelete?.name}</p>
            </div>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setDeleteModalOpen(false)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-gray-300 hover:bg-white/10 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={deleteProduct}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/20 transition-all"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
