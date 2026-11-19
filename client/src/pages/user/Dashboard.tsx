import {
  ArrowDownToLine,
  CreditCard,
  HandCoins,
  PiggyBank,
  Send,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";
import { StatCard } from "../../components/ui/StatCard";
import { useAuth } from "../../hooks/useAuth";
import { formatCurrency } from "../../utils/format";

const quickActions = [
  { label: "Send Money", path: "/send", icon: Send },
  { label: "Request Money", path: "/requests", icon: HandCoins },
  { label: "Receive Money", path: "/receive", icon: ArrowDownToLine },
  { label: "Add Expense", path: "/expenses", icon: CreditCard },
];

export default function Dashboard() {
  const { user } = useAuth();
  const firstName = user?.name.split(" ")[0] ?? "";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Hello, {firstName} 👋</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Here is an overview of your wallet and spending.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Wallet Balance"
          value={formatCurrency(0)}
          note="Live balance arrives in Phase 4 (Wallet)"
          icon={Wallet}
          accent="emerald"
        />
        <StatCard
          title="Monthly Income"
          value={formatCurrency(0)}
          note="Live data arrives in Phase 5 (Expenses)"
          icon={TrendingUp}
          accent="sky"
        />
        <StatCard
          title="Monthly Expenses"
          value={formatCurrency(0)}
          note="Live data arrives in Phase 5 (Expenses)"
          icon={TrendingDown}
          accent="rose"
        />
        <StatCard
          title="Budget Left"
          value={formatCurrency(0)}
          note="Live data arrives in Phase 7 (Budget)"
          icon={PiggyBank}
          accent="amber"
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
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

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Your account</h2>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Name</dt>
            <dd className="mt-0.5 font-medium text-slate-900 dark:text-white">{user?.name}</dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Email</dt>
            <dd className="mt-0.5 font-medium text-slate-900 dark:text-white">{user?.email}</dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Mobile</dt>
            <dd className="mt-0.5 font-medium text-slate-900 dark:text-white">{user?.phone ?? "Not added"}</dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Role</dt>
            <dd className="mt-0.5 font-medium text-slate-900 dark:text-white">{user?.role}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
