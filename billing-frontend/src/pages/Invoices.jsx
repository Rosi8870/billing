import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import { FileDown, Trash2, FileText, AlertCircle, Plus, Search, Eye, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useToast } from "../components/ui/toastContext";

export default function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [viewInvoice, setViewInvoice] = useState(null);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [invoiceToDelete, setInvoiceToDelete] = useState(null);
  const toast = useToast();

  const loadInvoices = () => {
    api
      .get("/invoices")
      .then((res) => {
        setInvoices(res.data);
        setLoading(false);
      })
      .catch(() => {
        toast.show("error", "Failed to load invoices");
        setLoading(false);
      });
  };

  useEffect(() => {
    let cancelled = false;
    api
      .get("/invoices")
      .then((res) => {
        if (!cancelled) {
          setInvoices(res.data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          toast.show("error", "Failed to load invoices");
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [toast]);

  const downloadPDF = async (id) => {
    try {
      const res = await api.get(`/invoices/${id}/pdf`, { responseType: "blob" });
      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank");
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      toast.show("error", "Failed to download invoice PDF");
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await api.put(`/invoices/${id}/status`, { status });
      toast.show("success", "Invoice status updated");
      loadInvoices();
    } catch {
      toast.show("error", "Failed to update status");
    }
  };

  const confirmDelete = (inv) => {
    setInvoiceToDelete(inv);
    setDeleteModalOpen(true);
  };

  const deleteInvoice = async () => {
    if (!invoiceToDelete) return;
    try {
      await api.delete(`/invoices/${invoiceToDelete._id}`);
      setDeleteModalOpen(false);
      setInvoiceToDelete(null);
      toast.show("success", "Invoice deleted and stock restored");
      loadInvoices();
    } catch {
      toast.show("error", "Failed to delete invoice");
    }
  };

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      const matchesStatus = statusFilter === "All" || (inv.status || "Pending") === statusFilter;
      const matchesQuery =
        !q ||
        inv.invoiceNumber?.toLowerCase().includes(q) ||
        inv.customer?.name?.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [invoices, search, statusFilter]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-white/10 border-t-amber-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6 relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Invoices</h1>
          <p className="text-zinc-400 text-sm mt-0.5">
            View, download PDFs &amp; manage payment status
          </p>
        </div>
        <Link
          to="/invoice/create"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-zinc-950 rounded-xl transition-all text-sm font-bold"
        >
          <Plus size={17} />
          New Bill
        </Link>
      </div>

      {/* Search & Status Filter */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by invoice # or customer..."
            className="input w-full !pl-10"
          />
        </div>
        <div className="flex gap-1.5 p-1 bg-[#121216] rounded-xl border border-white/10 w-fit">
          {["All", "Paid", "Pending", "Overdue"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                statusFilter === st
                  ? "bg-amber-400 text-zinc-950"
                  : "text-zinc-400 hover:text-white hover:bg-white/5"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* MOBILE VIEW */}
      <div className="space-y-4 md:hidden">
        {filteredInvoices.map((inv) => (
          <div key={inv._id} className="pro-card p-5 space-y-3">
            <div className="flex justify-between items-center">
              <div className="font-bold text-base text-white font-mono-num">
                {inv.invoiceNumber}
              </div>
              <select
                value={inv.status || "Pending"}
                onChange={(e) => updateStatus(inv._id, e.target.value)}
                className={`text-xs px-3 py-1 rounded-full outline-none cursor-pointer font-bold border ${
                  inv.status === "Paid"
                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                    : inv.status === "Overdue"
                    ? "bg-red-500/10 text-red-400 border-red-500/20"
                    : "bg-amber-400/10 text-amber-400 border-amber-400/20"
                }`}
              >
                <option value="Paid" className="bg-[#121216] text-white">Paid</option>
                <option value="Pending" className="bg-[#121216] text-white">Pending</option>
                <option value="Overdue" className="bg-[#121216] text-white">Overdue</option>
              </select>
            </div>

            <div className="text-sm text-zinc-300 font-medium">
              <span className="text-zinc-500">To:</span> {inv.customer?.name || "Walk-in"}
            </div>

            <div className="text-xs text-zinc-500">
              {new Date(inv.createdAt).toLocaleDateString()}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-white/[0.07]">
              <div className="font-extrabold text-amber-400 text-lg font-mono-num">
                ₹{inv.grandTotal?.toLocaleString()}
              </div>

              <div className="flex gap-1.5">
                <button
                  onClick={() => setViewInvoice(inv)}
                  className="p-2 rounded-lg bg-white/5 text-zinc-200 hover:bg-white/10 transition-colors"
                  title="View"
                >
                  <Eye size={16} />
                </button>
                <button
                  onClick={() => downloadPDF(inv._id)}
                  className="p-2 rounded-lg bg-amber-400/10 text-amber-400 hover:bg-amber-400/20 transition-colors"
                  title="Download PDF"
                >
                  <FileDown size={16} />
                </button>
                <button
                  onClick={() => confirmDelete(inv)}
                  className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
                  title="Delete"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          </div>
        ))}

        {filteredInvoices.length === 0 && (
          <div className="flex flex-col items-center justify-center py-14 px-4 text-center pro-card">
            <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-4">
              <FileText size={28} className="text-zinc-500" />
            </div>
            <h3 className="text-base font-bold text-white mb-1">No invoices found</h3>
            <p className="text-zinc-500 text-sm max-w-sm">
              Create your first invoice or adjust your search/status filter.
            </p>
          </div>
        )}
      </div>

      {/* DESKTOP VIEW */}
      <div className="hidden md:block pro-card overflow-hidden">
        {filteredInvoices.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-white/[0.02] border-b border-white/[0.07] text-zinc-500 text-[11px] uppercase tracking-wider font-bold">
                <tr>
                  <th className="px-6 py-3.5">Invoice No</th>
                  <th className="px-6 py-3.5">Customer</th>
                  <th className="px-6 py-3.5">Date</th>
                  <th className="px-6 py-3.5">Amount</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/[0.05]">
                {filteredInvoices.map((inv) => (
                  <tr key={inv._id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4 font-bold text-white font-mono-num">
                      {inv.invoiceNumber}
                    </td>

                    <td className="px-6 py-4 text-zinc-300 font-medium">
                      {inv.customer?.name || "Walk-in"}
                    </td>

                    <td className="px-6 py-4 text-zinc-500">
                      {new Date(inv.createdAt).toLocaleDateString()}
                    </td>

                    <td className="px-6 py-4 font-bold text-amber-400 font-mono-num">
                      ₹{inv.grandTotal?.toLocaleString()}
                    </td>

                    <td className="px-6 py-4">
                      <select
                        value={inv.status || "Pending"}
                        onChange={(e) => updateStatus(inv._id, e.target.value)}
                        className={`text-xs px-3 py-1 rounded-full outline-none cursor-pointer font-bold border ${
                          inv.status === "Paid"
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                            : inv.status === "Overdue"
                            ? "bg-red-500/10 text-red-400 border-red-500/20"
                            : "bg-amber-400/10 text-amber-400 border-amber-400/20"
                        }`}
                      >
                        <option value="Paid" className="bg-[#121216] text-white">Paid</option>
                        <option value="Pending" className="bg-[#121216] text-white">Pending</option>
                        <option value="Overdue" className="bg-[#121216] text-white">Overdue</option>
                      </select>
                    </td>

                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => setViewInvoice(inv)}
                          className="p-2 rounded-lg bg-white/5 text-zinc-300 hover:bg-white/10 hover:text-white transition-colors"
                          title="View Details"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          onClick={() => downloadPDF(inv._id)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 bg-amber-400/10 hover:bg-amber-400/20 transition-colors text-amber-400 text-xs font-bold border border-amber-400/20"
                        >
                          <FileDown size={14} />
                          PDF
                        </button>
                        <button
                          onClick={() => confirmDelete(inv)}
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
              <FileText size={28} className="text-zinc-500" />
            </div>
            <h3 className="text-base font-bold text-white mb-1">No invoices found</h3>
            <p className="text-zinc-500 text-sm max-w-sm">
              Create your first invoice or adjust your search/status filter.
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
                <h3 className="text-base font-bold text-white">Delete Invoice</h3>
                <p className="text-xs text-zinc-400">Stock will be restored automatically.</p>
              </div>
            </div>
            <div className="bg-[#09090b] rounded-xl p-3 mb-5 border border-white/10">
              <p className="text-sm font-semibold text-white truncate font-mono-num">
                {invoiceToDelete?.invoiceNumber}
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
                onClick={deleteInvoice}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-red-600 hover:bg-red-700 text-white transition-all"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Details Preview Modal */}
      {viewInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-[#121216] border border-white/10 rounded-2xl w-full max-w-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-5">
              <div>
                <h3 className="text-xl font-extrabold text-white font-mono-num">
                  {viewInvoice.invoiceNumber}
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {new Date(viewInvoice.createdAt).toLocaleDateString()} · Status:{" "}
                  <span className="font-semibold text-amber-400">
                    {viewInvoice.status || "Pending"}
                  </span>
                </p>
              </div>
              <button
                onClick={() => setViewInvoice(null)}
                className="p-2 rounded-lg bg-white/5 text-zinc-400 hover:text-white"
              >
                <X size={17} />
              </button>
            </div>

            <div className="bg-[#09090b] rounded-xl p-4 mb-5 border border-white/10">
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
                Bill To
              </p>
              <p className="font-bold text-white">
                {viewInvoice.customer?.name || "Walk-in"}
              </p>
              {viewInvoice.customer?.phone && (
                <p className="text-sm text-zinc-300 font-mono-num">
                  {viewInvoice.customer.phone}
                </p>
              )}
              {viewInvoice.customer?.gstNumber && (
                <p className="text-xs font-semibold text-emerald-400 mt-1 font-mono-num">
                  GSTIN: {viewInvoice.customer.gstNumber}
                </p>
              )}
            </div>

            <div className="overflow-x-auto mb-5">
              <table className="w-full text-sm text-left">
                <thead className="text-[11px] font-bold uppercase text-zinc-500 border-b border-white/10">
                  <tr>
                    <th className="py-2">Item</th>
                    <th className="py-2 text-right">Qty</th>
                    <th className="py-2 text-right">Price</th>
                    <th className="py-2 text-right">GST</th>
                    <th className="py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {(viewInvoice.items || []).map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 text-white font-medium">{item.name}</td>
                      <td className="py-2.5 text-right text-zinc-300 font-mono-num">
                        {item.quantity}
                      </td>
                      <td className="py-2.5 text-right text-zinc-300 font-mono-num">
                        ₹{item.price?.toLocaleString()}
                      </td>
                      <td className="py-2.5 text-right text-zinc-500 font-mono-num">
                        {item.gstPercent}%
                      </td>
                      <td className="py-2.5 text-right text-white font-bold font-mono-num">
                        ₹{item.total?.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-2 text-sm border-t border-white/10 pt-4">
              <div className="flex justify-between text-zinc-400">
                <span>Subtotal</span>
                <span className="font-mono-num">₹{viewInvoice.subTotal?.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>GST Total</span>
                <span className="font-mono-num">₹{viewInvoice.gstTotal?.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-white font-extrabold text-lg pt-2 border-t border-white/10">
                <span>Grand Total</span>
                <span className="text-amber-400 font-mono-num">
                  ₹{viewInvoice.grandTotal?.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => downloadPDF(viewInvoice._id)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-amber-400 hover:bg-amber-300 text-zinc-950 transition-colors"
              >
                <FileDown size={16} /> Download PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
