import {
  AlertTriangle,
  ArrowLeftRight,
  CreditCard,
  HandCoins,
  PiggyBank,
  Plus,
  Send,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../../api/client";
import { listRequestsApi } from "../../api/requests";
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
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,48,135,0.04),0_6px_18px_rgba(0,48,135,0.05)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none";

export default function Dashboard() {
  const { user } = useAuth();
  const firstName = user?.name.split(" ")[0] ?? "";

  const [balance, setBalance] = useState<string | null>(null);
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [budgets, setBudgets] = useState<BudgetStatus | null>(null);
  const [recent, setRecent] = useState<TransactionItem[]>([]);
  const [pendingIncoming, setPendingIncoming] = useState(0);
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
      listRequestsApi("incoming").catch(() => null),
    ])
      .then(([wallet, txns, sum, bud, reqs]) => {
        if (cancelled) return;
        setBalance(wallet.balance);
        setRecent(txns.items);
        setSummary(sum);
        setBudgets(bud);
        setPendingIncoming(reqs?.pendingIncoming ?? 0);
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
        <h1 className="text-2xl font-bold tracking-tight text-navy dark:text-white">Hello, {firstName} 👋</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Here is an overview of your wallet and spending.
        </p>
      </div>

      <ErrorBanner message={error} />

      {/* PayPal jaisa top row: balance + seedhe actions, aur pending requests */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy via-[#0a3fa0] to-brand-600 p-6 text-white shadow-[0_10px_30px_rgba(0,48,135,0.28)] sm:p-8 lg:col-span-2">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10" />
          <div className="pointer-events-none absolute -bottom-20 right-24 h-48 w-48 rounded-full bg-brand-400/20" />
          <p className="relative text-sm font-medium text-white/80">Wallet balance</p>
          <p className="relative mt-2 truncate text-4xl font-bold tracking-tight sm:text-5xl">
            {loading ? "—" : formatCurrency(balance ?? 0)}
          </p>
          <p className="relative mt-1 text-xs text-white/70">Simulated money, available to send</p>
          <div className="relative mt-6 flex flex-wrap gap-3">
            <Link
              to="/send"
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-navy shadow-sm transition hover:bg-brand-50"
            >
              <Send className="h-4 w-4" />
              Send
            </Link>
            <Link
              to="/requests"
              className="inline-flex items-center gap-2 rounded-full border-2 border-white/70 px-5 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              <HandCoins className="h-4 w-4" />
              Request
            </Link>
            <Link
              to="/wallet"
              className="inline-flex items-center gap-2 rounded-full border-2 border-white/70 px-5 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              <Plus className="h-4 w-4" />
              Add money
            </Link>
          </div>
        </div>

        <div className={`${cardClass} flex flex-col justify-between`}>
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-navy dark:text-white">Payment requests</h2>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-navy dark:bg-brand-500/15 dark:text-brand-300">
                <HandCoins className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-4 text-4xl font-bold tracking-tight text-navy dark:text-white">{loading ? "—" : pendingIncoming}</p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {pendingIncoming === 0 ? "Nothing waiting for you" : pendingIncoming === 1 ? "request waiting for you" : "requests waiting for you"}
            </p>
          </div>
          <Link to="/requests" className="mt-4 text-sm font-semibold text-navy hover:underline dark:text-brand-300">
            {pendingIncoming > 0 ? "Review requests" : "Request money"}
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Monthly Income"
          value={loading ? "—" : formatCurrency(summary?.income ?? 0)}
          note={monthNote}
          icon={TrendingUp}
          accent="brand"
        />
        <StatCard
          title="Monthly Expenses"
          value={loading ? "—" : formatCurrency(summary?.expense ?? 0)}
          note={monthNote}
          icon={TrendingDown}
          accent="brand"
        />
        <StatCard
          title="Budget Left"
          value={loading || overallRemaining === null ? "—" : formatCurrency(overallRemaining)}
          note={
            overall
              ? overallRemaining !== null && overallRemaining < 0
                ? "Over your monthly budget"
                : `of ${formatCurrency(overall.limit)} monthly budget`
              : "No overall budget set yet"
          }
          action={overall ? undefined : { label: "Set a budget", to: "/budget" }}
          icon={PiggyBank}
          accent="brand"
        />
      </div>

      {alerts.length > 0 && (
        <div className={cardClass}>
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-navy dark:text-white">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Budget alerts
            </h2>
            <Link to="/budget" className="text-sm font-semibold text-navy hover:underline dark:text-brand-300">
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
        <h2 className="text-base font-bold text-navy dark:text-white">More shortcuts</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {quickActions.map(({ label, path, icon: Icon }) => (
            <Link
              key={path}
              to={path}
              className="group flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-center text-sm font-semibold text-navy transition duration-200 hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-[0_8px_24px_rgba(0,112,224,0.12)] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-brand-400/60"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100 text-navy transition group-hover:bg-brand-600 group-hover:text-white dark:bg-brand-500/15 dark:text-brand-300">
                <Icon className="h-5 w-5" />
              </span>
              {label}
            </Link>
          ))}
        </div>
      </div>

      <div className={cardClass}>
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-navy dark:text-white">Recent transactions</h2>
          <Link to="/transactions" className="text-sm font-semibold text-navy hover:underline dark:text-brand-300">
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
