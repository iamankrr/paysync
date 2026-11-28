import { Check, Copy, Download, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getErrorMessage } from "../../api/client";
import { RefundPanel } from "../wallet/RefundPanel";
import { useAuth } from "../../hooks/useAuth";
import { downloadReceipt, statusLabel, typeLabel } from "../../utils/receipt";
import type { TransactionItem } from "../../types/wallet";
import { formatCurrency } from "../../utils/format";

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
import { transactionTitle } from "./TransactionRow";

interface Props {
  txn: TransactionItem;
  onClose: () => void;
  onRefunded?: () => void;
}

const chip: Record<TransactionItem["status"], string> = {
  COMPLETED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  PENDING: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  FAILED: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300",
};

export function TransactionDetailModal({ txn, onClose, onRefunded }: Props) {
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");
  const closeRef = useRef<HTMLButtonElement>(null);
  const isCredit = txn.direction === "CREDIT";

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function copyId() {
    try {
      await navigator.clipboard.writeText(txn.id);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked: the id is still visible */
    }
  }

  async function download() {
    setError("");
    setDownloading(true);
    try {
      await downloadReceipt(txn, user?.name ?? "PaySync user");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDownloading(false);
    }
  }

  const rows: [string, string][] = [
    ["Date and time", formatDateTime(txn.createdAt)],
    ["Type", typeLabel(txn.type)],
    [isCredit ? "From" : "To", txn.counterparty],
    ["Payment method", txn.paymentMethod],
  ];
  if (txn.gatewayPaymentId) rows.push(["Gateway payment ID", txn.gatewayPaymentId]);
  if (txn.note) rows.push(["Note", txn.note.replace(/^Simulated/, "Demo")]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-4 backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="txn-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="txn-title" className="truncate text-base font-semibold text-navy dark:text-white">
              {transactionTitle(txn)}
            </h2>
            <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${chip[txn.status]}`}>
              {statusLabel(txn.status)}
            </span>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-brand-600 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p
          className={`mt-4 text-3xl font-bold tabular-nums ${
            isCredit ? "text-emerald-600 dark:text-emerald-400" : "text-navy dark:text-white"
          }`}
        >
          {isCredit ? "+" : "-"}
          {formatCurrency(txn.amount)}
        </p>

        <dl className="mt-5 divide-y divide-slate-100 text-sm dark:divide-slate-800">
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-slate-500 dark:text-slate-400">Transaction ID</dt>
            <dd className="flex min-w-0 items-center gap-1.5">
              <span className="truncate font-mono text-xs text-slate-900 dark:text-white" title={txn.id}>
                {txn.id.slice(0, 8)}…{txn.id.slice(-4)}
              </span>
              <button
                type="button"
                onClick={() => void copyId()}
                aria-label="Copy transaction ID"
                className="rounded p-1 text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-brand-600 dark:hover:bg-slate-800"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              </button>
            </dd>
          </div>
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-2.5">
              <dt className="shrink-0 text-slate-500 dark:text-slate-400">{label}</dt>
              <dd className="break-all text-right font-medium text-slate-900 dark:text-white">{value}</dd>
            </div>
          ))}
        </dl>

        {txn.type === "TRANSFER" && isCredit && txn.status === "COMPLETED" && (
          <RefundPanel txnId={txn.id} onDone={onRefunded} />
        )}

        {error && (
          <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={() => void download()}
          disabled={downloading}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-brand-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:opacity-60"
        >
          <Download className="h-4 w-4" aria-hidden /> {downloading ? "Preparing receipt..." : "Download receipt (PDF)"}
        </button>
      </div>
    </div>
  );
}
