import { useCallback, useEffect, useState } from "react";
import { getErrorMessage } from "../../api/client";
import { getTransactionsRequest } from "../../api/wallet";
import { StatementCard } from "../../components/wallet/StatementCard";
import { ErrorBanner } from "../../components/ui/ErrorBanner";
import { ListSkeleton } from "../../components/ui/ListSkeleton";
import { TransactionDetailModal } from "../../components/ui/TransactionDetailModal";
import { TransactionRow } from "../../components/ui/TransactionRow";
import type { TransactionItem, TransactionPage, TransactionStatus, TransactionType } from "../../types/wallet";

type Kind = "all" | "sent" | "received" | "topup" | "withdrawal" | "refund";

const kinds: { id: Kind; label: string; type?: TransactionType; direction?: "DEBIT" | "CREDIT" }[] = [
  { id: "all", label: "All" },
  { id: "sent", label: "Sent", type: "TRANSFER", direction: "DEBIT" },
  { id: "received", label: "Received", type: "TRANSFER", direction: "CREDIT" },
  { id: "topup", label: "Add money", type: "TOPUP" },
  { id: "withdrawal", label: "Withdrawals", type: "WITHDRAWAL" },
  { id: "refund", label: "Refunds", type: "REFUND" },
];

const statuses: { label: string; value: TransactionStatus | undefined }[] = [
  { label: "Any status", value: undefined },
  { label: "Successful", value: "COMPLETED" },
  { label: "Pending", value: "PENDING" },
  { label: "Failed", value: "FAILED" },
];

const pill = (active: boolean) =>
  `rounded-full px-4 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${
    active
      ? "bg-brand-600 text-white"
      : "border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
  }`;

export default function Transactions() {
  const [kind, setKind] = useState<Kind>("all");
  const [status, setStatus] = useState<TransactionStatus | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<TransactionPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<TransactionItem | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const k = kinds.find((x) => x.id === kind);
    setLoading(true);
    setError("");
    getTransactionsRequest({ page, limit: 10, type: k?.type, direction: k?.direction, status })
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
  }, [page, kind, status, reloadKey]);

  const closeDetail = useCallback(() => setSelected(null), []);

  function changeKind(value: Kind) {
    setKind(value);
    setPage(1);
  }

  function changeStatus(value: TransactionStatus | undefined) {
    setStatus(value);
    setPage(1);
  }

  const items = data?.items ?? [];
  const pagination = data?.pagination;
  const filtered = kind !== "all" || status !== undefined;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy dark:text-white">Transactions</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Every payment in and out of your wallet. Select one to see details and download a receipt.
        </p>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by type">
          {kinds.map((f) => (
            <button key={f.id} type="button" aria-pressed={kind === f.id} onClick={() => changeKind(f.id)} className={pill(kind === f.id)}>
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          {statuses.map((s) => (
            <button
              key={s.label}
              type="button"
              aria-pressed={status === s.value}
              onClick={() => changeStatus(s.value)}
              className={pill(status === s.value)}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <StatementCard />

      <ErrorBanner message={error} />
      {error && (
        <button
          type="button"
          onClick={() => setReloadKey((k) => k + 1)}
          className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Try again
        </button>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <ListSkeleton rows={5} />
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center">
            <svg className="h-10 w-10 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m14 0h-2m-6 0h-2" />
            </svg>
            <p className="mt-3 text-sm font-medium text-navy dark:text-white">No transactions found</p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {filtered ? "Nothing matches these filters. Try another filter." : "Add money to your wallet to get started."}
            </p>
            {filtered && (
              <button
                type="button"
                onClick={() => {
                  setKind("all");
                  setStatus(undefined);
                  setPage(1);
                }}
                className="mt-4 rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((t) => (
              <TransactionRow key={t.id} txn={t} onSelect={setSelected} />
            ))}
          </div>
        )}

        {pagination && pagination.totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-sm dark:border-slate-800">
            <button
              type="button"
              onClick={() => setPage((p) => p - 1)}
              disabled={page <= 1 || loading}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Previous
            </button>
            <span className="text-slate-500 dark:text-slate-400">
              Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= pagination.totalPages || loading}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {selected && <TransactionDetailModal txn={selected} onClose={closeDetail} onRefunded={() => setReloadKey((k) => k + 1)} />}
    </div>
  );
}
