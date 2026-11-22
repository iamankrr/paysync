import { useEffect, useState } from "react";
import { getSystemTransactions } from "../../api/admin";
import type { SystemTransaction } from "../../api/admin";
import { getErrorMessage } from "../../api/client";
import { Loader2 } from "lucide-react";
import { formatCurrency, formatDateTime } from "../../utils/format";

export default function TransactionMonitor() {
  const [txns, setTxns] = useState<SystemTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const page = 1;

  useEffect(() => { load(); }, [page]);

  const load = async () => {
    try {
      const data = await getSystemTransactions(page);
      setTxns(data.items);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="p-8 text-center"><Loader2 className="animate-spin mx-auto" /></div>;

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">System Transactions</h1>
      {error && <div className="text-red-500">{error}</div>}
      <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700">
              <th className="p-4 text-left text-sm font-medium text-slate-500">Date</th>
              <th className="p-4 text-left text-sm font-medium text-slate-500">From / To</th>
              <th className="p-4 text-left text-sm font-medium text-slate-500">Type</th>
              <th className="p-4 text-left text-sm font-medium text-slate-500">Status</th>
              <th className="p-4 text-right text-sm font-medium text-slate-500">Amount</th>
            </tr>
          </thead>
          <tbody>
            {txns.map(t => (
              <tr key={t.id} className="border-b border-slate-100 dark:border-slate-800">
                <td className="p-4 text-sm text-slate-600">{formatDateTime(t.createdAt)}</td>
                <td className="p-4">
                  <div className="text-sm font-medium">{t.senderName} → {t.receiverName}</div>
                </td>
                <td className="p-4 text-sm">{t.type}</td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    t.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' :
                    t.status === 'PENDING' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {t.status}
                  </span>
                </td>
                <td className="p-4 text-right font-medium">{formatCurrency(t.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}