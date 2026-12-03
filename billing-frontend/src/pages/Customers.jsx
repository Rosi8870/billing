import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import { UserPlus, Phone, MapPin, Edit2, Trash2, Users, AlertCircle, Search, Download, Receipt, X } from "lucide-react";
import { useToast } from "../components/ui/toastContext";

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({
    name: "",
    phone: "",
    gstNumber: "",
    address: "",
  });
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState(null);
  const [ledgerCustomer, setLedgerCustomer] = useState(null);
  const [allInvoices, setAllInvoices] = useState([]);
  const toast = useToast();

  const loadCustomers = async () => {
    try {
      const res = await api.get("/customers");
      setCustomers(res.data);
    } catch {
      toast.show("error", "Failed to load customers");
    }
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.get("/customers"), api.get("/invoices")])
      .then(([custRes, invRes]) => {
        if (!cancelled) {
          setCustomers(custRes.data);
          setAllInvoices(invRes.data || []);
        }
      })
      .catch(() => {
        if (!cancelled) toast.show("error", "Failed to load customers");
      });
    return () => {
      cancelled = true;
    };
  }, [toast]);

  const addCustomer = async () => {
    if (!form.name || !form.phone) return;
    setLoading(true);
    try {
      if (editingId) {
        await api.put(`/customers/${editingId}`, form);
        setEditingId(null);
        toast.show("success", "Customer updated");
      } else {
        await api.post("/customers", form);
        toast.show("success", "Customer added");
      }

      setForm({ name: "", phone: "", gstNumber: "", address: "" });
      loadCustomers();
    } catch (err) {
      toast.show("error", err.response?.data?.msg || "Failed to save customer");
    } finally {
      setLoading(false);
    }
  };

  const editCustomer = (c) => {
    setEditingId(c._id);
    setForm({
      name: c.name,
      phone: c.phone,
      gstNumber: c.gstNumber || "",
      address: c.address || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const confirmDelete = (c) => {
    setCustomerToDelete(c);
    setDeleteModalOpen(true);
  };

  const deleteCustomer = async () => {
    if (!customerToDelete) return;
    try {
      await api.delete(`/customers/${customerToDelete._id}`);
      setDeleteModalOpen(false);
      setCustomerToDelete(null);
      toast.show("success", "Customer deleted");
      loadCustomers();
    } catch {
      toast.show("error", "Failed to delete customer");
    }
  };

  const escapeCSV = (val) => {
    const str = String(val ?? "");
    const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
    return `"${safe.replace(/"/g, '""')}"`;
  };

  const exportCSV = () => {
    const csv = [
      ["Name", "Phone", "GST", "Address"].join(","),
      ...customers.map((c) =>
        [c.name, c.phone, c.gstNumber || "", c.address || ""].map(escapeCSV).join(",")
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "customers.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q
      ? customers.filter(
          (c) =>
            c.name?.toLowerCase().includes(q) ||
            c.phone?.toLowerCase().includes(q) ||
            c.gstNumber?.toLowerCase().includes(q)
        )
      : customers;
  }, [customers, search]);

  const ledgerInvoices = useMemo(() => {
    if (!ledgerCustomer) return [];
    return allInvoices.filter(
      (inv) => inv.customer?._id === ledgerCustomer._id
    );
  }, [ledgerCustomer, allInvoices]);

  const ledgerStats = useMemo(() => {
    const spent = ledgerInvoices
      .filter((i) => i.status !== "Returned")
      .reduce((s, i) => s + (i.grandTotal || 0), 0);
    const due = ledgerInvoices
      .filter((i) => i.status !== "Returned" && i.status !== "Paid")
      .reduce((s, i) => s + (i.balanceDue ?? (i.grandTotal || 0) - (i.amountPaid || 0)), 0);
    return { spent, due };
  }, [ledgerInvoices]);

  return (
    <div className="space-y-6 relative">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-zinc-400 text-sm">Manage your client directory, GSTINs &amp; credit ledger</p>
        <button
          onClick={exportCSV}
          className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#121216] border border-white/10 hover:border-white/20 text-zinc-200 rounded-xl transition-all text-xs font-bold w-fit"
        >
          <Download size={15} /> Export CSV
        </button>
      </div>

      {/* ADD CUSTOMER CARD */}
      <div className="pro-card p-6">
        <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
          {editingId ? (
            <Edit2 size={17} className="text-amber-400" />
          ) : (
            <UserPlus size={17} className="text-amber-400" />
          )}
          {editingId ? "Edit Customer" : "Add New Customer"}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Customer Name
            </label>
            <input
              placeholder="e.g. John Doe"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input w-full"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Phone
            </label>
            <input
              placeholder="+91 9876543210"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="input w-full font-mono-num"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              GST Number
            </label>
            <input
              placeholder="Optional"
              value={form.gstNumber}
              onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
              className="input w-full font-mono-num"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Address
            </label>
            <input
              placeholder="Complete address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="input w-full"
            />
          </div>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <button
            onClick={addCustomer}
            disabled={loading || !form.name || !form.phone}
            className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 font-bold text-sm transition-all ${
              loading || !form.name || !form.phone
                ? "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                : "bg-amber-400 hover:bg-amber-300 text-zinc-950"
            }`}
          >
            {loading ? "Saving..." : editingId ? "Update Customer" : "Save Customer"}
          </button>
          {editingId && (
            <button
              onClick={() => {
                setEditingId(null);
                setForm({ name: "", phone: "", gstNumber: "", address: "" });
              }}
              className="inline-flex items-center rounded-xl px-5 py-2.5 font-semibold text-sm text-zinc-400 hover:bg-white/5 transition-all"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* Search Customers */}
      <div className="relative max-w-sm">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customers by name, phone, GST..."
          className="input w-full !pl-10"
        />
      </div>

      {/* MOBILE VIEW */}
      <div className="md:hidden space-y-4">
        {filteredCustomers.map((c) => (
          <div key={c._id} className="pro-card p-5 relative">
            <div className="absolute top-4 right-4 flex gap-1.5">
              <button
                onClick={() => setLedgerCustomer(c)}
                className="p-2 rounded-lg bg-amber-400/10 text-amber-400 hover:bg-amber-400/20 transition-colors"
                title="Customer Ledger"
              >
                <Receipt size={15} />
              </button>
              <button
                onClick={() => editCustomer(c)}
                className="p-2 rounded-lg bg-white/5 text-zinc-300 hover:bg-white/10 transition-colors"
              >
                <Edit2 size={15} />
              </button>
              <button
                onClick={() => confirmDelete(c)}
                className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
              >
                <Trash2 size={15} />
              </button>
            </div>

            <div className="font-bold text-base text-white pr-16 mb-2">{c.name}</div>

            <div className="flex items-center gap-2 text-sm text-zinc-300 mb-1 font-mono-num">
              <Phone size={14} className="text-zinc-500" /> {c.phone}
            </div>

            {c.address && (
              <div className="flex items-start gap-2 text-sm text-zinc-400 mb-3">
                <MapPin size={14} className="mt-0.5 text-zinc-500 shrink-0" />
                <span className="line-clamp-2">{c.address}</span>
              </div>
            )}

            <div className="pt-3 border-t border-white/[0.07] mt-3">
              {c.gstNumber ? (
                <span className="inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-bold border bg-emerald-500/10 text-emerald-400 border-emerald-500/20 font-mono-num">
                  GST: {c.gstNumber}
                </span>
              ) : (
                <span className="text-zinc-500 text-xs font-medium">No GST Provided</span>
              )}
            </div>
          </div>
        ))}

        {filteredCustomers.length === 0 && (
          <div className="flex flex-col items-center justify-center py-14 px-4 text-center pro-card">
            <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-4">
              <Users size={28} className="text-zinc-500" />
            </div>
            <h3 className="text-base font-bold text-white mb-1">No customers found</h3>
            <p className="text-zinc-500 text-sm max-w-sm">
              Add your first customer above or adjust your search.
            </p>
          </div>
        )}
      </div>

      {/* DESKTOP TABLE */}
      <div className="hidden md:block pro-card overflow-hidden">
        {filteredCustomers.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-white/[0.02] border-b border-white/[0.07] text-zinc-500 text-[11px] uppercase tracking-wider font-bold">
                <tr>
                  <th className="px-6 py-3.5">Name</th>
                  <th className="px-6 py-3.5">Phone</th>
                  <th className="px-6 py-3.5">GST</th>
                  <th className="px-6 py-3.5">Address</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {filteredCustomers.map((c) => (
                  <tr key={c._id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4 font-semibold text-white">{c.name}</td>
                    <td className="px-6 py-4 font-medium text-zinc-300 font-mono-num">
                      <div className="flex items-center gap-2">
                        <Phone size={14} className="text-zinc-500" /> {c.phone}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {c.gstNumber ? (
                        <span className="inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-bold border bg-emerald-500/10 text-emerald-400 border-emerald-500/20 font-mono-num">
                          {c.gstNumber}
                        </span>
                      ) : (
                        <span className="text-zinc-500 font-medium">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-zinc-400">
                      {c.address ? (
                        <div className="flex items-center gap-2">
                          <MapPin size={14} className="text-zinc-500 shrink-0" />
                          <span className="truncate max-w-[200px]" title={c.address}>
                            {c.address}
                          </span>
                        </div>
                      ) : (
                        <span className="text-zinc-500 font-medium">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => setLedgerCustomer(c)}
                          className="p-2 rounded-lg bg-amber-400/10 text-amber-400 hover:bg-amber-400/20 transition-colors"
                          title="Purchase History & Credit"
                        >
                          <Receipt size={15} />
                        </button>
                        <button
                          onClick={() => editCustomer(c)}
                          className="p-2 rounded-lg bg-white/5 text-zinc-300 hover:bg-white/10 hover:text-white transition-colors"
                          title="Edit"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          onClick={() => confirmDelete(c)}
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
              <Users size={28} className="text-zinc-500" />
            </div>
            <h3 className="text-base font-bold text-white mb-1">No customers found</h3>
            <p className="text-zinc-500 text-sm max-w-sm">
              Add your first customer above or adjust your search.
            </p>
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
                <h3 className="text-base font-bold text-white">Delete Customer</h3>
                <p className="text-xs text-zinc-400">This action cannot be undone.</p>
              </div>
            </div>
            <div className="bg-[#09090b] rounded-xl p-3 mb-5 border border-white/10">
              <p className="text-sm font-semibold text-white truncate">
                {customerToDelete?.name}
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
                onClick={deleteCustomer}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-red-600 hover:bg-red-700 text-white transition-all"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Customer Ledger Modal */}
      {ledgerCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-[#121216] border border-white/10 rounded-2xl w-full max-w-xl p-6 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-white">{ledgerCustomer.name} — Ledger</h3>
                <p className="text-xs text-zinc-400 font-mono-num">{ledgerCustomer.phone}</p>
              </div>
              <button
                onClick={() => setLedgerCustomer(null)}
                className="p-1.5 rounded-lg bg-white/5 text-zinc-400 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="p-3.5 rounded-xl bg-[#09090b] border border-white/10">
                <p className="text-[11px] font-bold uppercase text-zinc-500">Total Billed</p>
                <p className="text-lg font-extrabold text-white font-mono-num mt-1">
                  ₹{ledgerStats.spent.toLocaleString()}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#09090b] border border-white/10">
                <p className="text-[11px] font-bold uppercase text-zinc-500">Balance Due</p>
                <p className={`text-lg font-extrabold font-mono-num mt-1 ${ledgerStats.due > 0 ? "text-red-400" : "text-emerald-400"}`}>
                  ₹{ledgerStats.due.toLocaleString()}
                </p>
              </div>
            </div>

            {ledgerInvoices.length > 0 ? (
              <div className="space-y-2">
                {ledgerInvoices.map((inv) => (
                  <div
                    key={inv._id}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#09090b] border border-white/[0.07] text-sm"
                  >
                    <div>
                      <p className="font-bold text-white font-mono-num">{inv.invoiceNumber}</p>
                      <p className="text-xs text-zinc-500">
                        {new Date(inv.createdAt).toLocaleDateString()} · {inv.paymentMethod || "Cash"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-amber-400 font-mono-num">
                        ₹{inv.grandTotal?.toLocaleString()}
                      </p>
                      <p className="text-[11px] text-zinc-400">{inv.status}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-zinc-500 text-center py-6">
                No invoices recorded for this customer yet.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
