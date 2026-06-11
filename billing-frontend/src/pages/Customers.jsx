import { useEffect, useState } from "react";
import api from "../api/axios";
import { UserPlus, Phone, MapPin, Edit2, Trash2, Users, AlertCircle, Plus } from "lucide-react";

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    gstNumber: "",
    address: "",
  });
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState(null);

  const loadCustomers = async () => {
    const res = await api.get("/customers");
    setCustomers(res.data);
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const addCustomer = async () => {
    if (!form.name || !form.phone) return;
    setLoading(true);

    if (editingId) {
      await api.put(`/customers/${editingId}`, form);
      setEditingId(null);
    } else {
      await api.post("/customers", form);
    }

    setForm({ name: "", phone: "", gstNumber: "", address: "" });
    setLoading(false);
    loadCustomers();
  };

  const editCustomer = (c) => {
    setEditingId(c._id);
    setForm({
      name: c.name,
      phone: c.phone,
      gstNumber: c.gstNumber || "",
      address: c.address || "",
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const confirmDelete = (c) => {
    setCustomerToDelete(c);
    setDeleteModalOpen(true);
  };

  const deleteCustomer = async () => {
    if (!customerToDelete) return;
    await api.delete(`/customers/${customerToDelete._id}`);
    setDeleteModalOpen(false);
    setCustomerToDelete(null);
    loadCustomers();
  };

  const exportCSV = () => {
    const csv = [
      ["Name", "Phone", "GST", "Address"].join(","),
      ...customers.map(c => [c.name, c.phone, c.gstNumber || "", c.address || ""].join(","))
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "customers.csv";
    a.click();
  };

  return (
    <div className="space-y-6 relative">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400">Customers</h1>
          <p className="text-gray-400 text-sm mt-1">Manage your customer base</p>
        </div>
        <button
          onClick={exportCSV}
          className="px-5 py-2.5 bg-white/5 border border-white/10 hover:bg-white/10 text-white rounded-xl transition-all duration-300 text-sm font-semibold shadow-lg hover:shadow-white/5"
        >
          Export CSV
        </button>
      </div>

      {/* ADD CUSTOMER CARD */}
      <div className="glass-card p-6">
        <h3 className="text-lg font-bold text-white mb-5 flex items-center gap-2">
          {editingId ? <Edit2 size={18} className="text-blue-400" /> : <UserPlus size={18} className="text-pink-400" />}
          {editingId ? "Edit Customer" : "Add New Customer"}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5 ml-1">Customer Name</label>
            <input
              placeholder="e.g. John Doe"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input w-full"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5 ml-1">Phone</label>
            <input
              placeholder="+91 9876543210"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="input w-full"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5 ml-1">GST Number</label>
            <input
              placeholder="Optional"
              value={form.gstNumber}
              onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
              className="input w-full"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5 ml-1">Address</label>
            <input
              placeholder="Complete address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="input w-full"
            />
          </div>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <button
            onClick={addCustomer}
            disabled={loading || !form.name || !form.phone}
            className={`inline-flex items-center gap-2 rounded-xl px-6 py-2.5 font-bold text-white transition-all shadow-lg
              ${(loading || !form.name || !form.phone) ? "bg-white/5 text-gray-500 cursor-not-allowed border border-white/5" : "bg-gradient-to-r from-blue-500 to-purple-600 hover:scale-[1.02] hover:shadow-blue-500/25"}`}
          >
            {loading ? "Saving..." : editingId ? "Update Customer" : "Save Customer"}
          </button>
          {editingId && (
            <button
              onClick={() => {
                setEditingId(null);
                setForm({ name: "", phone: "", gstNumber: "", address: "" });
              }}
              className="inline-flex items-center rounded-xl px-6 py-2.5 font-semibold text-gray-300 hover:bg-white/10 hover:text-white transition-all border border-transparent hover:border-white/10"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* ================= MOBILE VIEW ================= */}
      <div className="md:hidden space-y-4">
        {customers.map((c) => (
          <div
            key={c._id}
            className="glass-card p-5 relative group"
          >
            <div className="absolute top-4 right-4 flex gap-2">
              <button onClick={() => editCustomer(c)} className="p-2 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-colors">
                <Edit2 size={16} />
              </button>
              <button onClick={() => confirmDelete(c)} className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors">
                <Trash2 size={16} />
              </button>
            </div>
            
            <div className="font-bold text-lg text-white pr-16 mb-2">{c.name}</div>

            <div className="flex items-center gap-2 text-sm text-gray-300 mb-1">
              <Phone size={14} className="text-gray-400" /> {c.phone}
            </div>

            {c.address && (
              <div className="flex items-start gap-2 text-sm text-gray-300 mb-3">
                <MapPin size={14} className="mt-0.5 text-gray-400 shrink-0" /> <span className="line-clamp-2">{c.address}</span>
              </div>
            )}

            <div className="pt-3 border-t border-white/5 mt-3">
              {c.gstNumber ? (
                <span className="inline-flex items-center rounded-md px-2.5 py-1 text-xs font-bold ring-1 ring-inset bg-emerald-500/10 text-emerald-400 ring-emerald-500/20">
                  GST: {c.gstNumber}
                </span>
              ) : (
                <span className="text-gray-500 text-xs font-medium">No GST Provided</span>
              )}
            </div>
          </div>
        ))}

        {customers.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center glass-card">
            <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-4">
              <Users size={32} className="text-gray-500" />
            </div>
            <h3 className="text-lg font-bold text-white mb-1">No customers found</h3>
            <p className="text-gray-400 text-sm max-w-sm">You haven't added any customers yet. Create your first customer above to get started.</p>
          </div>
        )}
      </div>

      {/* ================= DESKTOP TABLE ================= */}
      <div className="hidden md:block glass-card overflow-hidden">
        {customers.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-white/5 border-b border-white/10 text-gray-400 text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4 font-semibold">Name</th>
                  <th className="px-6 py-4 font-semibold">Phone</th>
                  <th className="px-6 py-4 font-semibold">GST</th>
                  <th className="px-6 py-4 font-semibold">Address</th>
                  <th className="px-6 py-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {customers.map((c) => (
                  <tr
                    key={c._id}
                    className="hover:bg-white/[0.02] transition-colors group"
                  >
                    <td className="px-6 py-4 font-semibold text-white">
                      {c.name}
                    </td>
                    <td className="px-6 py-4 font-medium text-gray-300">
                      <div className="flex items-center gap-2">
                        <Phone size={14} className="text-gray-500" /> {c.phone}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {c.gstNumber ? (
                        <span className="inline-flex items-center rounded-md px-2.5 py-1 text-xs font-bold ring-1 ring-inset bg-emerald-500/10 text-emerald-400 ring-emerald-500/20">
                          {c.gstNumber}
                        </span>
                      ) : (
                        <span className="text-gray-500 font-medium">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-gray-400">
                      {c.address ? (
                        <div className="flex items-center gap-2">
                          <MapPin size={14} className="text-gray-500 shrink-0" />
                          <span className="truncate max-w-[200px]" title={c.address}>{c.address}</span>
                        </div>
                      ) : (
                        <span className="text-gray-500 font-medium">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => editCustomer(c)} className="p-2 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-colors" title="Edit">
                          <Edit2 size={16} />
                        </button>
                        <button onClick={() => confirmDelete(c)} className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors" title="Delete">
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
              <Users size={32} className="text-gray-500" />
            </div>
            <h3 className="text-lg font-bold text-white mb-1">No customers found</h3>
            <p className="text-gray-400 text-sm max-w-sm">You haven't added any customers yet. Create your first customer above to get started.</p>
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
                <h3 className="text-lg font-bold text-white">Delete Customer</h3>
                <p className="text-sm text-gray-400">This action cannot be undone.</p>
              </div>
            </div>
            <div className="bg-white/5 rounded-lg p-3 mb-6 border border-white/5">
              <p className="text-sm font-medium text-white truncate">{customerToDelete?.name}</p>
            </div>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setDeleteModalOpen(false)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-gray-300 hover:bg-white/10 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={deleteCustomer}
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
