import { useEffect, useState } from "react";
import { getAdminMerchants, updateMerchantStatus } from "../../api/admin";
import type { AdminMerchant } from "../../api/admin";
import { getErrorMessage } from "../../api/client";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";

export default function MerchantManagement() {
  const [merchants, setMerchants] = useState<AdminMerchant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const page = 1;

  useEffect(() => { load(); }, [page]);

  const load = async () => {
    try {
      const data = await getAdminMerchants(page);
      setMerchants(data.items);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const setStatus = async (id: string, status: any) => {
    try {
      await updateMerchantStatus(id, status);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (loading) return <div className="p-8 text-center"><Loader2 className="animate-spin mx-auto" /></div>;

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Merchant Management</h1>
      {error && <div className="text-red-500">{error}</div>}
      <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700">
              <th className="p-4 text-left text-sm font-medium text-slate-500">Business</th>
              <th className="p-4 text-left text-sm font-medium text-slate-500">Type</th>
              <th className="p-4 text-left text-sm font-medium text-slate-500">Status</th>
              <th className="p-4 text-right text-sm font-medium text-slate-500">Actions</th>
            </tr>
          </thead>
          <tbody>
            {merchants.map(m => (
              <tr key={m.id} className="border-b border-slate-100 dark:border-slate-800">
                <td className="p-4">
                  <div className="font-medium">{m.businessName}</div>
                  <div className="text-xs text-slate-500">{m.user.email}</div>
                </td>
                <td className="p-4 text-sm">{m.businessType}</td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    m.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' :
                    m.status === 'PENDING_VERIFICATION' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {m.status}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <div className="flex justify-end gap-2">
                    {m.status !== 'ACTIVE' && (
                      <button onClick={() => setStatus(m.id, 'ACTIVE')} className="text-emerald-500 hover:text-emerald-700">
                        <CheckCircle size={18} />
                      </button>
                    )}
                    {m.status !== 'SUSPENDED' && (
                      <button onClick={() => setStatus(m.id, 'SUSPENDED')} className="text-red-500 hover:text-red-700">
                        <XCircle size={18} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}