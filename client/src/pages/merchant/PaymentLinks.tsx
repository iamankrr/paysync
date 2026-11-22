import { Link2, Plus, Trash2, Edit2, Copy, CheckCircle, AlertCircle, Loader2, ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { listPaymentLinks, createPaymentLink, updatePaymentLinkStatus } from "../../api/merchant";
import type { PaymentLink, PaginatedResponse } from "../../api/merchant";
import { getErrorMessage } from "../../api/client";
import { formatCurrency } from "../../utils/format";

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  PAUSED: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  EXPIRED: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  COMPLETED: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
};

export default function PaymentLinks() {
  const navigate = useNavigate();
  const [links, setLinks] = useState<PaymentLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [modalData, setModalData] = useState({
    amount: "",
    description: "",
    expiresAt: "",
    customerEmail: "",
    customerPhone: "",
    redirectUrl: "",
  });

  useEffect(() => {
    load();
  }, [page]);

  const load = async () => {
    try {
      const data: PaginatedResponse<PaymentLink> = await listPaymentLinks(page, 20);
      setLinks(data.items);
      setTotalPages(data.totalPages);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await createPaymentLink({
        amount: parseFloat(modalData.amount),
        description: modalData.description,
        expiresAt: modalData.expiresAt || undefined,
        customerEmail: modalData.customerEmail || undefined,
        customerPhone: modalData.customerPhone || undefined,
        redirectUrl: modalData.redirectUrl || undefined,
      });
      setShowModal(false);
      setModalData({ amount: "", description: "", expiresAt: "", customerEmail: "", customerPhone: "", redirectUrl: "" });
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const handleStatusChange = async (id: string, status: "ACTIVE" | "PAUSED" | "EXPIRED" | "COMPLETED") => {
    try {
      await updatePaymentLinkStatus(id, status);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const copyLink = (token: string) => {
    const url = `${window.location.origin}/pay/${token}`;
    navigator.clipboard.writeText(url);
  };

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
  });

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Payment Links</h1>
          <button disabled className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" /> Creating...
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Payment Links</h1>
          <p className="mt-1 text-slate-600 dark:text-slate-400">Create and share payment links with your customers</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-400 flex items-center gap-2"
        >
          <Plus className="h-4 w-4" /> Create Payment Link
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {links.length === 0 ? (
          <div className="p-12 text-center">
            <Link2 className="mx-auto h-12 w-12 text-slate-300 dark:text-slate-600" />
            <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-white">No payment links yet</h3>
            <p className="mt-1 text-slate-500 dark:text-slate-400">Create your first payment link to start collecting payments</p>
            <button
              onClick={() => setShowModal(true)}
              className="mt-4 rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-400"
            >
              Create Payment Link
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700">
                  <th className="text-left p-4 text-sm font-medium text-slate-500 dark:text-slate-400">Token</th>
                  <th className="text-left p-4 text-sm font-medium text-slate-500 dark:text-slate-400">Amount</th>
                  <th className="text-left p-4 text-sm font-medium text-slate-500 dark:text-slate-400">Description</th>
                  <th className="text-left p-4 text-sm font-medium text-slate-500 dark:text-slate-400">Status</th>
                  <th className="text-left p-4 text-sm font-medium text-slate-500 dark:text-slate-400">Customer</th>
                  <th className="text-left p-4 text-sm font-medium text-slate-500 dark:text-slate-400">Expires</th>
                  <th className="text-right p-4 text-sm font-medium text-slate-500 dark:text-slate-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {links.map(link => (
                  <tr key={link.id} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="p-4 font-mono text-sm text-slate-900 dark:text-white max-w-xs truncate">{link.token}</td>
                    <td className="p-4 text-sm text-slate-900 dark:text-white font-medium">{formatCurrency(link.amount)}</td>
                    <td className="p-4 text-sm text-slate-600 dark:text-slate-400 max-w-xs truncate">{link.description}</td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[link.status]}`}>
                        {link.status}
                      </span>
                    </td>
                    <td className="p-4 text-sm text-slate-600 dark:text-slate-400">
                      {link.customerEmail || link.customerPhone || <span className="text-slate-400">—</span>}
                    </td>
                    <td className="p-4 text-sm text-slate-600 dark:text-slate-400">
                      {link.expiresAt ? formatDate(link.expiresAt) : <span className="text-slate-400">Never</span>}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => copyLink(link.token)}
                          className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition"
                          title="Copy Link"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => window.open(`${window.location.origin}/pay/${link.token}`, "_blank")}
                          className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition"
                          title="Open"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </button>
                        {link.status === "ACTIVE" && (
                          <button
                            onClick={() => handleStatusChange(link.id, "PAUSED")}
                            className="p-2 text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 transition"
                            title="Pause"
                          >
                            <AlertCircle className="h-4 w-4" />
                          </button>
                        )}
                        {link.status === "PAUSED" && (
                          <button
                            onClick={() => handleStatusChange(link.id, "ACTIVE")}
                            className="p-2 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition"
                            title="Activate"
                          >
                            <CheckCircle className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleStatusChange(link.id, "EXPIRED")}
                          className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition"
                          title="Expire"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <span className="text-sm text-slate-600 dark:text-slate-400">Page {page} of {totalPages}</span>
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 dark:bg-slate-900 animate-in max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Create Payment Link</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                ✕
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Amount <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  max="1000000"
                  required
                  value={modalData.amount}
                  onChange={e => setModalData(prev => ({ ...prev, amount: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-sm text-slate-900 dark:text-white dark:bg-slate-950 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30"
                  placeholder="100.00"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Description <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  maxLength={200}
                  required
                  value={modalData.description}
                  onChange={e => setModalData(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-sm text-slate-900 dark:text-white dark:bg-slate-950 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30"
                  placeholder="e.g., Invoice #1234"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Expires At (Optional)
                </label>
                <input
                  type="datetime-local"
                  value={modalData.expiresAt}
                  onChange={e => setModalData(prev => ({ ...prev, expiresAt: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-sm text-slate-900 dark:text-white dark:bg-slate-950 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Customer Email (Optional)
                </label>
                <input
                  type="email"
                  value={modalData.customerEmail}
                  onChange={e => setModalData(prev => ({ ...prev, customerEmail: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-sm text-slate-900 dark:text-white dark:bg-slate-950 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30"
                  placeholder="customer@example.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Customer Phone (Optional)
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  value={modalData.customerPhone}
                  onChange={e => setModalData(prev => ({ ...prev, customerPhone: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-sm text-slate-900 dark:text-white dark:bg-slate-950 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30"
                  placeholder="9876543210"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Redirect URL (Optional)
                </label>
                <input
                  type="url"
                  value={modalData.redirectUrl}
                  onChange={e => setModalData(prev => ({ ...prev, redirectUrl: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-sm text-slate-900 dark:text-white dark:bg-slate-950 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30"
                  placeholder="https://myshop.com/thank-you"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-1 rounded-lg bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-400 disabled:opacity-60"
                >
                  {creating ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : "Create Payment Link"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}