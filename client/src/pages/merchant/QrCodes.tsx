import { QrCode, Plus, Trash2, Edit2, Eye, Copy, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { listQrCodes, createQrCode, updateQrCodeStatus } from "../../api/merchant";
import type { QrCode as QrCodeType } from "../../api/merchant";
import { getErrorMessage } from "../../api/client";

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  PAUSED: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  EXPIRED: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

export default function QrCodes() {
  const navigate = useNavigate();
  const [qrCodes, setQrCodes] = useState<QrCodeType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalData, setModalData] = useState({ amount: "", description: "", expiresAt: "" });

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    try {
      const data = await listQrCodes();
      setQrCodes(data);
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
      await createQrCode({
        amount: modalData.amount ? parseFloat(modalData.amount) : undefined,
        description: modalData.description || undefined,
        expiresAt: modalData.expiresAt || undefined,
      });
      setShowModal(false);
      setModalData({ amount: "", description: "", expiresAt: "" });
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const handleStatusChange = async (id: string, status: "ACTIVE" | "PAUSED" | "EXPIRED") => {
    try {
      await updateQrCodeStatus(id, status);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
  });

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">QR Codes</h1>
          <button disabled className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 flex items-center gap-2">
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
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">QR Codes</h1>
          <p className="mt-1 text-slate-600 dark:text-slate-400">Create and manage QR codes for receiving payments</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 flex items-center gap-2"
        >
          <Plus className="h-4 w-4" /> Create QR Code
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {qrCodes.length === 0 ? (
          <div className="p-12 text-center">
            <QrCode className="mx-auto h-12 w-12 text-slate-300 dark:text-slate-600" />
            <h3 className="mt-4 text-lg font-medium text-slate-900 dark:text-white">No QR codes yet</h3>
            <p className="mt-1 text-slate-500 dark:text-slate-400">Create your first QR code to start accepting payments</p>
            <button
              onClick={() => setShowModal(true)}
              className="mt-4 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
            >
              Create QR Code
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700">
                  <th className="text-left p-4 text-sm font-medium text-slate-500 dark:text-slate-400">Code</th>
                  <th className="text-left p-4 text-sm font-medium text-slate-500 dark:text-slate-400">Amount</th>
                  <th className="text-left p-4 text-sm font-medium text-slate-500 dark:text-slate-400">Description</th>
                  <th className="text-left p-4 text-sm font-medium text-slate-500 dark:text-slate-400">Status</th>
                  <th className="text-left p-4 text-sm font-medium text-slate-500 dark:text-slate-400">Scans</th>
                  <th className="text-left p-4 text-sm font-medium text-slate-500 dark:text-slate-400">Expires</th>
                  <th className="text-right p-4 text-sm font-medium text-slate-500 dark:text-slate-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {qrCodes.map(qr => (
                  <tr key={qr.id} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="p-4 font-mono text-sm text-slate-900 dark:text-white">{qr.code}</td>
                    <td className="p-4 text-sm text-slate-900 dark:text-white">
                      {qr.amount ? `₹${qr.amount.toLocaleString("en-IN")}` : <span className="text-slate-400">Any amount</span>}
                    </td>
                    <td className="p-4 text-sm text-slate-600 dark:text-slate-400 max-w-xs truncate">
                      {qr.description || <span className="text-slate-400">—</span>}
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[qr.status]}`}>
                        {qr.status}
                      </span>
                    </td>
                    <td className="p-4 text-sm text-slate-900 dark:text-white">{qr.scanCount}</td>
                    <td className="p-4 text-sm text-slate-600 dark:text-slate-400">
                      {qr.expiresAt ? formatDate(qr.expiresAt) : <span className="text-slate-400">Never</span>}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {qr.status === "ACTIVE" && (
                          <button
                            onClick={() => handleStatusChange(qr.id, "PAUSED")}
                            className="p-2 text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 transition"
                            title="Pause"
                          >
                            <AlertCircle className="h-4 w-4" />
                          </button>
                        )}
                        {qr.status === "PAUSED" && (
                          <button
                            onClick={() => handleStatusChange(qr.id, "ACTIVE")}
                            className="p-2 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition"
                            title="Activate"
                          >
                            <CheckCircle className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleStatusChange(qr.id, "EXPIRED")}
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

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 dark:bg-slate-900 animate-in">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Create QR Code</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                ✕
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Amount (Optional)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  max="1000000"
                  value={modalData.amount}
                  onChange={e => setModalData(prev => ({ ...prev, amount: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-sm text-slate-900 dark:text-white dark:bg-slate-950 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
                  placeholder="Leave empty for variable amount"
                />
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Leave empty to let customer enter amount</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={modalData.description}
                  onChange={e => setModalData(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-sm text-slate-900 dark:text-white dark:bg-slate-950 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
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
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-sm text-slate-900 dark:text-white dark:bg-slate-950 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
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
                  className="flex-1 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
                >
                  {creating ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : "Create QR Code"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}