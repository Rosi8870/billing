import { useEffect, useState } from "react";
import api from "../api/axios";
import { FileDown, Trash2, FileText, AlertCircle, Plus } from "lucide-react";
import { Link } from "react-router-dom";

export default function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [invoiceToDelete, setInvoiceToDelete] = useState(null);

  const loadInvoices = () => {
    api.get("/invoices").then((res) => {
      setInvoices(res.data);
      setLoading(false);
    });
  };

  useEffect(() => {
    loadInvoices();
  }, []);

  const downloadPDF = (id) => {
    const pdfUrl = `${import.meta.env.VITE_API_URL}/invoices/${id}/pdf`;
    window.open(pdfUrl, "_blank");
  };

  const updateStatus = async (id, status) => {
    await api.put(`/invoices/${id}/status`, { status });
    loadInvoices();
  };

  const confirmDelete = (inv) => {
    setInvoiceToDelete(inv);
    setDeleteModalOpen(true);
  };

  const deleteInvoice = async () => {
    if (!invoiceToDelete) return;
    await api.delete(`/invoices/${invoiceToDelete._id}`);
    setDeleteModalOpen(false);
    setInvoiceToDelete(null);
    loadInvoices();
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400">Invoices</h1>
          <p className="text-gray-400 text-sm mt-1">
            View & manage generated invoices
          </p>
        </div>
        <Link
          to="/invoice/create"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-500 to-purple-600 hover:scale-[1.02] hover:shadow-blue-500/25 text-white rounded-xl transition-all duration-300 text-sm font-semibold shadow-lg"
        >
          <Plus size={18} />
          Create Invoice
        </Link>
      </div>

      {/* ================= MOBILE VIEW ================= */}
      <div className="space-y-4 md:hidden">
        {invoices.map((inv) => (
          <div
            key={inv._id}
            className="glass-card p-5 space-y-3 relative group"
          >
            <div className="flex justify-between items-center">
              <div className="font-bold text-lg text-white">
                {inv.invoiceNumber}
              </div>
              <select
                value={inv.status || "Pending"}
                onChange={(e) => updateStatus(inv._id, e.target.value)}
                className={`text-xs px-3 py-1 rounded-full outline-none appearance-none cursor-pointer font-bold ring-1 ring-inset
                  ${inv.status === "Paid" ? "bg-emerald-500/10 text-emerald-400 ring-emerald-500/20" : 
                    inv.status === "Overdue" ? "bg-red-500/10 text-red-400 ring-red-500/20" : 
                    "bg-yellow-500/10 text-yellow-400 ring-yellow-500/20"}`}
              >
                <option value="Paid" className="bg-[#0b0f1a] text-white">Paid</option>
                <option value="Pending" className="bg-[#0b0f1a] text-white">Pending</option>
                <option value="Overdue" className="bg-[#0b0f1a] text-white">Overdue</option>
              </select>
            </div>

            <div className="text-sm text-gray-300 font-medium">
              <span className="text-gray-500">To:</span> {inv.customer?.name || "Walk-in"}
            </div>

            <div className="text-sm text-gray-400">
              <span className="text-gray-500">Date:</span> {new Date(inv.createdAt).toLocaleDateString()}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-white/5 mt-3">
              <div className="font-extrabold text-white text-lg">
                ₹{inv.grandTotal?.toLocaleString()}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => downloadPDF(inv._id)}
                  className="p-2 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-colors"
                >
                  <FileDown size={18} />
                </button>
                <button
                  onClick={() => confirmDelete(inv)}
                  className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          </div>
        ))}
        
        {invoices.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center glass-card">
            <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-4">
              <FileText size={32} className="text-gray-500" />
            </div>
            <h3 className="text-lg font-bold text-white mb-1">No invoices found</h3>
            <p className="text-gray-400 text-sm max-w-sm">You haven't generated any invoices yet. Create your first invoice to get started.</p>
          </div>
        )}
      </div>

      {/* ================= DESKTOP VIEW ================= */}
      <div className="hidden md:block glass-card overflow-hidden">
        {invoices.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-white/5 border-b border-white/10 text-gray-400 text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4 font-semibold">Invoice No</th>
                  <th className="px-6 py-4 font-semibold">Customer</th>
                  <th className="px-6 py-4 font-semibold">Date</th>
                  <th className="px-6 py-4 font-semibold">Amount</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/5">
                {invoices.map((inv) => (
                  <tr
                    key={inv._id}
                    className="hover:bg-white/[0.02] transition-colors group"
                  >
                    <td className="px-6 py-4 font-bold text-white">
                      {inv.invoiceNumber}
                    </td>

                    <td className="px-6 py-4 text-gray-300 font-medium">
                      {inv.customer?.name || "Walk-in"}
                    </td>

                    <td className="px-6 py-4 text-gray-400">
                      {new Date(inv.createdAt).toLocaleDateString()}
                    </td>

                    <td className="px-6 py-4 font-bold text-white">
                      ₹{inv.grandTotal?.toLocaleString()}
                    </td>

                    <td className="px-6 py-4">
                      <select
                        value={inv.status || "Pending"}
                        onChange={(e) => updateStatus(inv._id, e.target.value)}
                        className={`text-xs px-3 py-1 rounded-full outline-none appearance-none cursor-pointer font-bold ring-1 ring-inset
                          ${inv.status === "Paid" ? "bg-emerald-500/10 text-emerald-400 ring-emerald-500/20" : 
                            inv.status === "Overdue" ? "bg-red-500/10 text-red-400 ring-red-500/20" : 
                            "bg-yellow-500/10 text-yellow-400 ring-yellow-500/20"}`}
                      >
                        <option value="Paid" className="bg-[#0b0f1a] text-white">Paid</option>
                        <option value="Pending" className="bg-[#0b0f1a] text-white">Pending</option>
                        <option value="Overdue" className="bg-[#0b0f1a] text-white">Overdue</option>
                      </select>
                    </td>

                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => downloadPDF(inv._id)}
                          className="inline-flex items-center gap-2 rounded-lg px-3 py-2
                            bg-blue-500/10 hover:bg-blue-500/20 transition-colors text-blue-400 text-sm font-semibold"
                        >
                          <FileDown size={16} />
                          PDF
                        </button>
                        <button
                          onClick={() => confirmDelete(inv)}
                          className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={18} />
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
              <FileText size={32} className="text-gray-500" />
            </div>
            <h3 className="text-lg font-bold text-white mb-1">No invoices found</h3>
            <p className="text-gray-400 text-sm max-w-sm">You haven't generated any invoices yet. Create your first invoice to get started.</p>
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
                <h3 className="text-lg font-bold text-white">Delete Invoice</h3>
                <p className="text-sm text-gray-400">This action cannot be undone.</p>
              </div>
            </div>
            <div className="bg-white/5 rounded-lg p-3 mb-6 border border-white/5">
              <p className="text-sm font-medium text-white truncate">Invoice {invoiceToDelete?.invoiceNumber}</p>
            </div>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setDeleteModalOpen(false)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-gray-300 hover:bg-white/10 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={deleteInvoice}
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
