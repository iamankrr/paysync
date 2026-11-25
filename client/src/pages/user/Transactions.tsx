import { useEffect, useState } from "react";
import { getErrorMessage } from "../../api/client";
import { getTransactionsRequest } from "../../api/wallet";
import { ErrorBanner } from "../../components/ui/ErrorBanner";
import { ListSkeleton } from "../../components/ui/ListSkeleton";
import { TransactionRow } from "../../components/ui/TransactionRow";
import type { TransactionPage, TransactionType } from "../../types/wallet";

const filters: { label: string; value: TransactionType | undefined }[] = [
  { label: "All", value: undefined },
  { label: "Top-ups", value: "TOPUP" },
  { label: "Transfers", value: "TRANSFER" },
];


export default function Transactions() {
  const [type, setType] = useState<TransactionType | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<TransactionPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    getTransactionsRequest({ page, limit: 10, type })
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
  }, [page, type]);

  function changeFilter(value: TransactionType | undefined) {
    setType(value);
    setPage(1);
  }

  const items = data?.items ?? [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900 dark:text-white">Transactions</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Every payment in and out of your wallet.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f.label}
            onClick={() => changeFilter(f.value)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              type === f.value
                ? "bg-primary-600 text-white"
                : "border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:text-slate-300 dark:hover:bg-zinc-800"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <ErrorBanner message={error} />

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        {loading ? (
          <ListSkeleton rows={5} />
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center">
            <svg className="h-10 w-10 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m14 0h-2m-6 0h-2" />
            </svg>
            <p className="mt-3 text-sm font-medium text-navy-900 dark:text-white">No transactions found</p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Try another filter, or add money to your wallet.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-zinc-800">
            {items.map((t) => (
              <TransactionRow key={t.id} txn={t} />
            ))}
          </div>
        )}

        {pagination && pagination.totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-sm dark:border-zinc-800">
            <button
              onClick={() => setPage((p) => p - 1)}
              disabled={page <= 1 || loading}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:text-slate-300 dark:hover:bg-zinc-800"
            >
              Previous
            </button>
            <span className="text-slate-500 dark:text-slate-400">
              Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
            </span>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= pagination.totalPages || loading}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:text-slate-300 dark:hover:bg-zinc-800"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}