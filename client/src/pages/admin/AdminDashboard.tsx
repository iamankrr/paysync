import { Users, Building2, CreditCard, TrendingUp, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { getAdminStats } from "../../api/admin";
import type { AdminStats } from "../../api/admin";
import { getErrorMessage } from "../../api/client";
import { formatCurrency } from "../../utils/format";

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    try {
      const data = await getAdminStats();
      setStats(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="p-8 text-center">Loading stats...</div>;
  if (error) return <div className="p-8 text-red-500">{error}</div>;

  const statCards = [
    { label: "Total Users", value: stats?.totalUsers, icon: Users, color: "blue" },
    { label: "Active Merchants", value: stats?.totalMerchants, icon: Building2, color: "emerald" },
    { label: "Pending Merchants", value: stats?.pendingMerchants, icon: Clock, color: "amber" },
    { label: "Total Transactions", value: stats?.totalTransactions, icon: CreditCard, color: "purple" },
    { label: "Total Volume", value: formatCurrency(stats?.totalVolume || 0), icon: TrendingUp, color: "orange" },
    { label: "System Balance", value: formatCurrency(stats?.totalWalletBalance || 0), icon: Users, color: "slate" },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Admin Dashboard</h1>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
                <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
              </div>
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-${color}-100 dark:bg-${color}-900/30`}>
                <Icon className={`h-6 w-6 text-${color}-600 dark:text-${color}-400`} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}