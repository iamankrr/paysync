import { PiggyBank } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../../api/client";
import type { BudgetItem } from "../../types/analytics";
import { formatCurrency } from "../../utils/format";

interface Props {
  loading: boolean;
  /** Overall monthly budget (category ALL), or null when none is set */
  budget: BudgetItem | null;
  /** Income minus expenses for the month, as a string like "1250.00" */
  net: string;
  /** Month the numbers belong to, "YYYY-MM" */
  month: string;
  onSetBudget: (amount: number) => Promise<void>;
}

const presets = [15000, 25000, 30000];

function daysLeftInMonth(month: string): number {
  const [y, m] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const ist = new Date(Date.now() + 330 * 60 * 1000);
  const sameMonth = ist.getUTCFullYear() === y && ist.getUTCMonth() + 1 === m;
  return sameMonth ? daysInMonth - ist.getUTCDate() + 1 : daysInMonth;
}

const barColor = { OK: "bg-brand-600", WARNING: "bg-amber-500", EXCEEDED: "bg-rose-500" } as const;

export function BudgetCard({ loading, budget, net, month, onSetBudget }: Props) {
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState("");

  async function choose(amount: number) {
    setError("");
    setBusy(amount);
    try {
      await onSetBudget(amount);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  const shell =
    "rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,48,135,0.04),0_6px_18px_rgba(0,48,135,0.05)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none";

  const header = (
    <div className="flex items-center justify-between">
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Budget left</p>
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-navy dark:bg-brand-500/15 dark:text-brand-300">
        <PiggyBank className="h-5 w-5" />
      </span>
    </div>
  );

  if (loading) {
    return (
      <div className={shell} aria-busy="true">
        {header}
        <div className="mt-4 h-8 w-32 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="mt-3 h-2 w-full animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  if (!budget) {
    const netNum = Number(net);
    const saving = netNum >= 0;
    return (
      <div className={shell}>
        {header}
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
          {saving ? "You are saving " : "You have spent "}
          <span className={`font-bold ${saving ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
            {formatCurrency(Math.abs(netNum))}
          </span>
          {saving ? " so far this month." : " more than you earned this month."}
        </p>
        <p className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">Set a monthly budget</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p}
              type="button"
              disabled={busy !== null}
              onClick={() => void choose(p)}
              className="rounded-full border border-slate-200 px-3.5 py-1.5 text-sm font-semibold text-slate-700 transition hover:border-brand-500 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-brand-500/10"
            >
              {busy === p ? "Saving…" : `₹${p.toLocaleString("en-IN")}`}
            </button>
          ))}
        </div>
        {error && (
          <p role="alert" className="mt-2 text-xs text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}
        <Link to="/budget" className="mt-3 inline-block text-sm font-semibold text-brand-700 hover:underline dark:text-brand-300">
          Set a custom budget
        </Link>
      </div>
    );
  }

  const remaining = Number(budget.remaining);
  const over = remaining < 0;
  const percent = Math.max(0, Math.min(100, budget.percent));
  const daysLeft = daysLeftInMonth(month);

  return (
    <div className={shell}>
      {header}
      <p className={`mt-3 truncate text-2xl font-bold tracking-tight ${over ? "text-rose-600 dark:text-rose-400" : "text-navy dark:text-white"}`}>
        {formatCurrency(Math.abs(remaining))}
        {over && <span className="ml-1.5 text-sm font-semibold">over</span>}
      </p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        {formatCurrency(budget.spent)} spent of {formatCurrency(budget.limit)}
      </p>
      <div
        role="progressbar"
        aria-label="Monthly budget used"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
      >
        <div className={`h-full rounded-full ${barColor[budget.status]}`} style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
        {over ? (
          "Budget exceeded. Try to hold back for the rest of the month."
        ) : (
          <>
            Safe to spend <span className="font-bold text-navy dark:text-white">{formatCurrency(Math.floor((remaining / daysLeft) * 100) / 100)}</span> / day
            <span className="text-slate-500 dark:text-slate-400">
              {" "}
              · {daysLeft} {daysLeft === 1 ? "day" : "days"} left
            </span>
          </>
        )}
      </p>
      <Link to="/budget" className="mt-3 inline-block text-sm font-semibold text-brand-700 hover:underline dark:text-brand-300">
        Manage budget
      </Link>
    </div>
  );
}
