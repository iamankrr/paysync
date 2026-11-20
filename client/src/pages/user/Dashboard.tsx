import {
  AlertTriangle,
  ArrowLeftRight,
  CreditCard,
  PiggyBank,
  Plus,
  Send,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../../api/client";
import { getBudgetStatusRequest } from "../../api/budgets";
import { getSummaryRequest } from "../../api/expenses";
import { getTransactionsRequest, getWalletRequest } from "../../api/wallet";
import { ErrorBanner } from "../../components/ui/ErrorBanner";
import { ListSkeleton } from "../../components/ui/ListSkeleton";
import { StatCard } from "../../components/ui/StatCard";
import { TransactionRow } from "../../components/ui/TransactionRow";
import { useAuth } from "../../hooks/useAuth";
import type { BudgetStatus } from "../../types/analytics";
import type { MonthlySummary } from "../../types/expense";
import type { TransactionItem } from "../../types/wallet";
import { formatCurrency, formatMonth } from "../../utils/format";

const quickActions = [
  { label: "Send Money", path: "/send", icon: Send },
  { label: "Add Money", path: "/wallet", icon: Plus },
  { label: "Add Expense", path: "/expenses", icon: CreditCard },
  { label: "Transactions", path: "/transactions", icon: ArrowLeftRight },
];

const cardClass =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900";

export default function Dashboard() {
  const { user } = useAuth();
  const firstName = user?.name.split(" ")[0] ?? "";

  const [balance, setBalance] = useState<string | null>(null);
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [budgets, setBudgets] = useState<BudgetStatus | null>(null);
  const [recent, setRecent] = useState<TransactionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getWalletRequest(),
      getTransactionsRequest({ page: 1, limit: 5 }),
      getSummaryRequest(),
      // Budget ka data na aaye to baaki dashboard chalta rahe
      getBudgetStatusRequest().catch(() => null),
    ])
      .then(([wallet, txns, sum, bud]) => {
        if (cancelled) return;
        setBalance(wallet.balance);
        setRecent(txns.items);
        setSummary(sum);
        setBudgets(bud);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const monthNote = summary ? formatMonth(summary.month) : "This month";
  const overall = budgets?.budgets.find((b) => b.category === "ALL");
  const overallRemaining = overall ? Number(overall.remaining) : null;
  const alerts = budgets?.alerts ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Hello, {firstName} 👋</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Here is an overview of your wallet and spending.
        </p>
      </div>

      <ErrorBanner message={error} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Wallet Balance"
          value={loading ? "—" : formatCurrency(balance ?? 0)}
          note="Simulated money, available to send"
          icon={Wallet}
          accent="emerald"
        />
        <StatCard
          title="Monthly Income"
          value={loading ? "—" : formatCurrency(summary?.income ?? 0)}
          note={monthNote}
          icon={TrendingUp}
          accent="sky"
        />
        <StatCard
          title="Monthly Expenses"
          value={loading ? "—" : formatCurrency(summary?.expense ?? 0)}
          note={monthNote}
          icon={TrendingDown}
          accent="rose"
        />
        <StatCard
          title="Budget Left"
          value={loading || overallRemaining === null ? "—" : formatCurrency(overallRemaining)}
          note={
            overall
              ? overallRemaining !== null && overallRemaining < 0
                ? "Over your monthly budget"
                : `of ${formatCurrency(overall.limit)} monthly budget`
              : "Set an overall budget in Budget Manager"
          }
          icon={PiggyBank}
          accent="amber"
        />
      </div>

      {alerts.length > 0 && (
        <div className={cardClass}>
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Budget alerts
            </h2>
            <Link to="/budget" className="text-sm font-medium text-emerald-600 hover:underline dark:text-emerald-400">
              Manage budgets
            </Link>
          </div>
          <ul className="mt-3 space-y-2">
            {alerts.slice(0, 3).map((a) => (
              <li
                key={a.category}
                className={`rounded-lg px-3 py-2 text-sm ${
                  a.status === "EXCEEDED"
                    ? "bg-red-500/10 text-red-700 dark:text-red-300"
                    : "bg-amber-500/10 text-amber-700 dark:text-amber-300"
                }`}
              >
                {a.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={cardClass}>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Quick actions</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {quickActions.map(({ label, path, icon: Icon }) => (
            <Link
              key={path}
              to={path}
              className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 p-4 text-center text-sm font-medium text-slate-700 transition hover:border-emerald-500/50 hover:bg-emerald-500/5 dark:border-slate-800 dark:text-slate-300"
            >
              <Icon className="h-5 w-5 text-emerald-500" />
              {label}
            </Link>
          ))}
        </div>
      </div>

      <div className={cardClass}>
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Recent transactions</h2>
          <Link to="/transactions" className="text-sm font-medium text-emerald-600 hover:underline dark:text-emerald-400">
            View all
          </Link>
        </div>
        <div className="mt-3">
          {loading ? (
            <ListSkeleton rows={3} />
          ) : recent.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No transactions yet. Add money to get started.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recent.map((t) => (
                <TransactionRow key={t.id} txn={t} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
