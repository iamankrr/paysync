import { Pencil, Plus, Trash2, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { getErrorMessage } from "../../api/client";
import { deleteExpenseRequest, getExpensesRequest, getSummaryRequest } from "../../api/expenses";
import { ExpenseFormModal } from "../../components/expenses/ExpenseFormModal";
import { ErrorBanner } from "../../components/ui/ErrorBanner";
import { ListSkeleton } from "../../components/ui/ListSkeleton";
import { Modal } from "../../components/ui/Modal";
import { Select } from "../../components/ui/Select";
import { StatCard } from "../../components/ui/StatCard";
import { useDebounce } from "../../hooks/useDebounce";
import { useToast } from "../../hooks/useToast";
import type {
  ExpenseCategory,
  ExpenseItem,
  ExpensePage,
  FlowType,
  MonthlySummary,
  PaymentMethod,
} from "../../types/expense";
import {
  CATEGORY_META,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
} from "../../utils/categories";
import { formatCurrency, formatDate, formatMonth } from "../../utils/format";

interface Filters {
  type?: FlowType;
  category?: ExpenseCategory;
  paymentMethod?: PaymentMethod;
  from: string;
  to: string;
}

const typeFilters: { label: string; value: FlowType | undefined }[] = [
  { label: "All", value: undefined },
  { label: "Expenses", value: "EXPENSE" },
  { label: "Income", value: "INCOME" },
];

const cardClass = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900";
const pagerButtonClass = "rounded-lg border border-slate-200 px-3 py-1.5 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:text-slate-300 dark:hover:bg-zinc-800";

function ExpenseRow({
  item,
  onEdit,
  onDelete,
}: {
  item: ExpenseItem;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const meta = CATEGORY_META[item.category];
  const Icon = meta.icon;
  const isIncome = item.type === "INCOME";

  return (
    <div className="flex items-center gap-3 py-3">
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
          isIncome
            ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
            : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
        }`}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
          {item.description || meta.label}
        </p>
        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
          {meta.label} · {PAYMENT_METHOD_LABELS[item.paymentMethod]} · {formatDate(item.date)}
        </p>
      </div>
      <p
        className={`text-sm font-semibold ${
          isIncome ? "text-emerald-600 dark:text-emerald-400" : "text-slate-900 dark:text-white"
        }`}
      >
        {isIncome ? "+" : "-"}
        {formatCurrency(item.amount)}
      </p>
      <div className="flex gap-1">
        <button
          onClick={onEdit}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          aria-label="Edit"
        >
          <Pencil className="h-4 w-4" />
        </button>
        <button
          onClick={onDelete}
          className="rounded-lg p-2 text-slate-500 hover:bg-red-500/10 hover:text-red-500 dark:text-slate-400"
          aria-label="Delete"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export default function Expenses() {
  const { showToast } = useToast();
  const [filters, setFilters] = useState<Filters>({ from: "", to: "" });
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebounce(searchInput, 400);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ExpensePage | null>(null);
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [formState, setFormState] = useState<{ item: ExpenseItem | null } | null>(null);
  const [deleting, setDeleting] = useState<ExpenseItem | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getSummaryRequest()
      .then((s) => {
        if (!cancelled) setSummary(s);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    getExpensesRequest({
      page,
      limit: 10,
      type: filters.type,
      category: filters.category,
      paymentMethod: filters.paymentMethod,
      search: debouncedSearch.trim() || undefined,
      from: filters.from || undefined,
      to: filters.to || undefined,
    })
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
  }, [page, filters, debouncedSearch, refreshKey]);

  function updateFilters(patch: Partial<Filters>) {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  }

  function clearFilters() {
    setFilters({ from: "", to: "" });
    setSearchInput("");
    setPage(1);
  }

  async function handleDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await deleteExpenseRequest(deleting.id);
      showToast("Record deleted");
      if (data && data.items.length === 1 && page > 1) setPage((p) => p - 1);
      setDeleting(null);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setDeleteBusy(false);
    }
  }

  const items = data?.items ?? [];
  const pagination = data?.pagination;
  const hasFilters = Boolean(
    filters.type || filters.category || filters.paymentMethod || filters.from || filters.to || searchInput,
  );
  const monthLabel = summary ? formatMonth(summary.month) : "This month";
  const topCategories = summary?.expenseByCategory.slice(0, 5) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900 dark:text-white">Expenses</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Track where your money comes from and where it goes.
          </p>
        </div>
        <button
          onClick={() => setFormState({ item: null })}
          className="flex items-center gap-2 rounded-full bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700"
        >
          <Plus className="h-4 w-4" />
          Add record
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Income"
          value={formatCurrency(summary?.income ?? 0)}
          note={monthLabel}
          icon={TrendingUp}
          accent="sky"
        />
        <StatCard
          title="Expenses"
          value={formatCurrency(summary?.expense ?? 0)}
          note={monthLabel}
          icon={TrendingDown}
          accent="rose"
        />
        <StatCard
          title="Net savings"
          value={formatCurrency(summary?.net ?? 0)}
          note="Income minus expenses"
          icon={Wallet}
          accent="emerald"
        />
      </div>

      {topCategories.length > 0 && (
        <div className={cardClass}>
          <h2 className="text-base font-semibold text-navy-900 dark:text-white">
            Where your money went · {monthLabel}
          </h2>
          <div className="mt-4 space-y-3">
            {topCategories.map((c) => (
              <div key={c.category}>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-700 dark:text-slate-300">{CATEGORY_META[c.category].label}</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {formatCurrency(c.total)} · {c.percent}%
                  </span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800">
                  <div className="h-2 rounded-full bg-primary-500" style={{ width: `${c.percent}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className={`${cardClass} space-y-4`}>
        <div className="relative">
          <svg className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
            placeholder="Search by description..."
            aria-label="Search"
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/30 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white dark:placeholder-slate-500"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {typeFilters.map((f) => (
            <button
              key={f.label}
              onClick={() => updateFilters({ type: f.value, category: undefined })}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                filters.type === f.value
                  ? "bg-primary-600 text-white"
                  : "border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:text-slate-300 dark:hover:bg-zinc-800"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            label="Category"
            name="filterCategory"
            value={filters.category ?? ""}
            onChange={(e) =>
              updateFilters({ category: (e.target.value || undefined) as ExpenseCategory | undefined })
            }
          >
            <option value="">All categories</option>
            {filters.type !== "INCOME" && (
              <optgroup label="Expenses">
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_META[c].label}
                  </option>
                ))}
              </optgroup>
            )}
            {filters.type !== "EXPENSE" && (
              <optgroup label="Income">
                {INCOME_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_META[c].label}
                  </option>
                ))}
              </optgroup>
            )}
          </Select>
          <Select
            label="Paid via"
            name="filterPayment"
            value={filters.paymentMethod ?? ""}
            onChange={(e) =>
              updateFilters({ paymentMethod: (e.target.value || undefined) as PaymentMethod | undefined })
            }
          >
            <option value="">All methods</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {PAYMENT_METHOD_LABELS[m]}
              </option>
            ))}
          </Select>
          <label htmlFor="filterFrom" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            From
          </label>
          <input
            id="filterFrom"
            name="filterFrom"
            type="date"
            value={filters.from}
            onChange={(e) => updateFilters({ from: e.target.value })}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/30 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder-slate-500 dark:[color-scheme:dark]"
          />
          <label htmlFor="filterTo" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            To
          </label>
          <input
            id="filterTo"
            name="filterTo"
            type="date"
            value={filters.to}
            onChange={(e) => updateFilters({ to: e.target.value })}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/30 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder-slate-500 dark:[color-scheme:dark]"
          />
        </div>

        {hasFilters && (
          <button
            onClick={clearFilters}
            className="text-sm font-medium text-primary-600 hover:text-primary-700 hover:underline dark:text-primary-300 dark:hover:text-primary-200"
          >
            Clear all filters
          </button>
        )}
      </div>

      <ErrorBanner message={error} />

      <div className={cardClass}>
        {loading ? (
          <ListSkeleton rows={5} />
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center">
            <svg className="h-10 w-10 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m14 0h-2m-6 0h-2" />
            </svg>
            <p className="mt-3 text-sm font-medium text-navy-900 dark:text-white">
              {hasFilters ? "No records match your filters" : "No records yet"}
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {hasFilters ? "Try changing or clearing the filters." : "Add your first income or expense to begin."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-zinc-800">
            {items.map((item) => (
              <ExpenseRow
                key={item.id}
                item={item}
                onEdit={() => setFormState({ item })}
                onDelete={() => setDeleting(item)}
              />
            ))}
          </div>
        )}

        {pagination && pagination.totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-sm dark:border-zinc-800">
            <button onClick={() => setPage((p) => p - 1)} disabled={page <= 1 || loading} className={pagerButtonClass}>
              Previous
            </button>
            <span className="text-slate-500 dark:text-slate-400">
              Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
            </span>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= pagination.totalPages || loading}
              className={pagerButtonClass}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {formState && (
        <ExpenseFormModal
          key={formState.item?.id ?? "new"}
          initial={formState.item}
          onClose={() => setFormState(null)}
          onSaved={() => {
            setFormState(null);
            setRefreshKey((k) => k + 1);
          }}
        />
      )}

      {deleting && (
        <Modal title="Delete this record?" onClose={() => (deleteBusy ? undefined : setDeleting(null))}>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {deleting.description || CATEGORY_META[deleting.category].label} ·{" "}
            <span className="font-semibold">{formatCurrency(deleting.amount)}</span>. This cannot be undone.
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