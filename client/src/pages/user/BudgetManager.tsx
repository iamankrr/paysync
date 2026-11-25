import { useEffect, useState, type FormEvent } from "react";
import { getErrorMessage } from "../../api/client";
import { deleteBudgetRequest, getBudgetStatusRequest, setBudgetRequest } from "../../api/budgets";
import { Button } from "../../components/ui/Button";
import { ErrorBanner } from "../../components/ui/ErrorBanner";
import { ListSkeleton } from "../../components/ui/ListSkeleton";
import { Modal } from "../../components/ui/Modal";
import { MonthSwitcher } from "../../components/ui/MonthSwitcher";
import { Select } from "../../components/ui/Select";
import { useToast } from "../../hooks/useToast";
import type { BudgetItem, BudgetStatus, BudgetStatusName } from "../../types/analytics";
import { CATEGORY_META, EXPENSE_CATEGORIES } from "../../utils/categories";
import { formatCurrency } from "../../utils/format";
import { currentMonth } from "../../utils/months";
import { validateAmount } from "../../utils/validation";

const cardClass = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900";

const STATUS_STYLE: Record<BudgetStatusName, { bar: string; text: string; label: string }> = {
  OK: { bar: "bg-emerald-500", text: "text-emerald-600 dark:text-emerald-400", label: "On track" },
  WARNING: { bar: "bg-amber-500", text: "text-amber-600 dark:text-amber-400", label: "Almost used" },
  EXCEEDED: { bar: "bg-red-500", text: "text-red-600 dark:text-red-400", label: "Exceeded" },
};

export default function BudgetManager() {
  const { showToast } = useToast();
  const [month, setMonth] = useState(currentMonth());
  const [data, setData] = useState<BudgetStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [category, setCategory] = useState("ALL");
  const [limit, setLimit] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<BudgetItem | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    getBudgetStatusRequest(month)
      .then((d) => {
        if (!cancelled) setData(d);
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
  }, [month, refreshKey]);

  function changeCategory(value: string) {
    setCategory(value);
    setFormError("");
    const existing = data?.budgets.find((b) => b.category === value);
    setLimit(existing ? String(Number(existing.limit)) : "");
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setFormError("");

    const value = Number(limit);
    const problem = validateAmount(value, 1, 10000000);
    if (problem) {
      setFormError(problem);
      return;
    }

    setSaving(true);
    try {
      await setBudgetRequest(category, value);
      showToast("Budget saved");
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await deleteBudgetRequest(deleting.id);
      showToast("Budget deleted");
      setDeleting(null);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setDeleteBusy(false);
    }
  }

  const budgets = data?.budgets ?? [];
  const alerts = data?.alerts ?? [];
  const exists = budgets.some((b) => b.category === category);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900 dark:text-white">Budget Manager</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Set monthly limits. They repeat every month, and you are warned at 80%.
          </p>
        </div>
        <MonthSwitcher month={month} onChange={setMonth} />
      </div>

      <ErrorBanner message={error} />

      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((a) => (
            <div
              key={a.category}
              className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
                a.status === "EXCEEDED"
                  ? "border-red-500/40 bg-red-500/5 text-red-700 dark:text-red-300"
                  : "border-amber-500/40 bg-amber-500/5 text-amber-700 dark:text-amber-300"
              }`}
            >
              <svg className="mt-0.5 h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.34 0L3.34 16.5c-.77 1.333.23 3 2.34 3h13.32c2.106 0 3.213-1.442 2.34-3L14.34 4c-.77-1.333-2.694-1.333-3.34 0z" />
              </svg>
              <span>{a.message}</span>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSave} className={`${cardClass} space-y-4`}>
        <h2 className="text-base font-semibold text-navy-900 dark:text-white">Set a budget</h2>
        <ErrorBanner message={formError} />
        <div className="grid gap-4 sm:grid-cols-3 sm:items-end">
          <Select label="Category" name="budgetCategory" value={category} onChange={(e) => changeCategory(e.target.value)}>
            <option value="ALL">Overall (all expenses)</option>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_META[c].label}
              </option>
            ))}
          </Select>
          <label htmlFor="budgetLimit" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Monthly limit (₹)
          </label>
          <input
            id="budgetLimit"
            name="budgetLimit"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="1"
            placeholder="e.g. 15000"
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            required
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/30 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder-slate-500 dark:[color-scheme:dark]"
          />
          <Button type="submit" loading={saving}>
            {exists ? "Update budget" : "Save budget"}
          </Button>
        </div>
      </form>

      <div className={cardClass}>
        <h2 className="text-base font-semibold text-navy-900 dark:text-white">Budget vs actual spending</h2>
        <div className="mt-4">
          {loading ? (
            <ListSkeleton rows={3} />
          ) : budgets.length === 0 ? (
            <div className="flex flex-col items-center py-8 text-center">
              <svg className="h-10 w-10 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3-.895-3-2s1.343-2 3-2 3 .895 3 2-.895 2-3 2m0 8c-1.657 0-3-.895-3-2s1.343-2 3-2 3 .895 3 2-.895 2-3 2m0-8c-1.657 0-3-.895-3-2s1.343-2 3-2 3 .895 3 2-.895 2-3 2" />
              </svg>
              <p className="mt-3 text-sm font-medium text-navy-900 dark:text-white">No budgets yet</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Set an overall monthly budget above, then add limits for categories like Food or Shopping.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {budgets.map((b) => {
                const style = STATUS_STYLE[b.status];
                const remaining = Number(b.remaining);
                return (
                  <div key={b.id}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-navy-900 dark:text-white">{b.label}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {formatCurrency(b.spent)} of {formatCurrency(b.limit)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-semibold ${style.text}`}>
                          {style.label} · {b.percent}%
                        </span>
                        <button
                          onClick={() => setDeleting(b)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-red-500/10 hover:text-red-500 dark:text-slate-400"
                          aria-label={`Delete ${b.label} budget`}
                        >
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5.038 7H7" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M10 7v10" />
                          </svg>
                        </button>
                      </div>
                    </div>
                    <div className="mt-2 h-2.5 rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-2.5 rounded-full ${style.bar}`}
                        style={{ width: `${Math.min(b.percent, 100)}%` }}
                      />
                    </div>
                    <p className={`mt-1 text-xs ${remaining < 0 ? style.text : "text-slate-500 dark:text-slate-400"}`}>
                      {remaining < 0
                        ? `Over budget by ${formatCurrency(Math.abs(remaining))}`
                        : `${formatCurrency(remaining)} left`}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {deleting && (
        <Modal title="Delete this budget?" onClose={() => (deleteBusy ? undefined : setDeleting(null))}>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {deleting.label} · {formatCurrency(deleting.limit)} per month. Your expenses are not affected.
          </p>
          <div className="mt-5 flex gap-2">
            <button
              onClick={() => setDeleting(null)}
              disabled={deleteBusy}
              className="flex-1 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-60 dark:border-zinc-700 dark:text-slate-300 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              disabled={deleteBusy}
              className="flex-1 rounded-lg bg-red-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-400 disabled:opacity-60"
            >
              {deleteBusy ? "Deleting..." : "Delete"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}