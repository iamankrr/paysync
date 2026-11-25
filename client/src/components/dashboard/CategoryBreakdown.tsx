import { Link } from "react-router-dom";
import type { CategoryBreakdown as Row } from "../../types/expense";
import { formatCurrency } from "../../utils/format";

interface Props {
  loading: boolean;
  items: Row[];
  monthLabel: string;
}

function labelOf(category: string): string {
  if (category === "OTHER_EXPENSE") return "Other";
  const lower = category.replace(/_/g, " ").toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

const shell =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,48,135,0.04),0_6px_18px_rgba(0,48,135,0.05)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none";

export function CategoryBreakdown({ loading, items, monthLabel }: Props) {
  const top = [...items].sort((a, b) => Number(b.total) - Number(a.total)).slice(0, 5);

  return (
    <div className={shell}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-bold text-navy dark:text-white">Where your money went</h2>
        <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">{monthLabel}</span>
      </div>

      {loading ? (
        <div className="mt-4 space-y-4" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-2">
              <div className="h-3 w-1/3 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-2 w-full animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      ) : top.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">No expenses logged this month yet.</p>
          <Link to="/expenses" className="mt-2 inline-block text-sm font-semibold text-brand-700 hover:underline dark:text-brand-300">
            Add your first expense
          </Link>
        </div>
      ) : (
        <ul className="mt-4 space-y-4">
          {top.map((row) => (
            <li key={row.category}>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate font-medium text-slate-800 dark:text-slate-200">{labelOf(row.category)}</span>
                <span className="shrink-0 font-semibold text-navy dark:text-white">
                  {formatCurrency(row.total)}
                  <span className="ml-2 text-xs font-medium text-slate-500 dark:text-slate-400">{Math.round(row.percent)}%</span>
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={`${labelOf(row.category)} share of expenses`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(row.percent)}
                className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.max(2, Math.min(100, row.percent))}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
