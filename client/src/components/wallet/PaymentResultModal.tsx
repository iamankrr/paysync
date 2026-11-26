import { Check, Copy, Loader2, X } from "lucide-react";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { formatCurrency } from "../../utils/format";

export type PaymentView =
  | { kind: "verifying" }
  | { kind: "success"; amount: string; balance: string; transactionId: string }
  | { kind: "failed"; message: string };

interface Props {
  view: PaymentView;
  onClose: () => void;
  onRetry: () => void;
}

export function PaymentResultModal({ view, onClose, onRetry }: Props) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (view.kind === "verifying") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view.kind, onClose]);

  async function copyId(id: string) {
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked: the id is still visible to copy by hand */
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pay-title"
    >
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl dark:bg-slate-900"
      >
        {view.kind === "verifying" && (
          <div aria-live="polite">
            <Loader2 className="mx-auto h-12 w-12 animate-spin text-brand-600" />
            <h2 id="pay-title" className="mt-5 text-lg font-bold text-navy dark:text-white">
              Verifying your payment
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Please wait. Do not close this window or press back.
            </p>
          </div>
        )}

        {view.kind === "success" && (
          <div aria-live="polite">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 16 }}
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-500/20"
            >
              <Check className="h-9 w-9 text-emerald-600 dark:text-emerald-400" strokeWidth={3} />
            </motion.div>
            <h2 id="pay-title" className="mt-5 text-lg font-bold text-navy dark:text-white">
              Payment successful
            </h2>
            <p className="mt-1 text-3xl font-bold tabular-nums text-navy dark:text-white">{formatCurrency(view.amount)}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">added to your wallet (test mode)</p>

            <dl className="mt-5 space-y-2 rounded-xl bg-slate-50 p-4 text-left text-sm dark:bg-slate-800/60">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">New balance</dt>
                <dd className="font-semibold tabular-nums text-slate-900 dark:text-white">{formatCurrency(view.balance)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Transaction ID</dt>
                <dd className="flex min-w-0 items-center gap-1.5">
                  <span className="truncate font-mono text-xs text-slate-900 dark:text-white" title={view.transactionId}>
                    {view.transactionId.slice(0, 8)}…
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyId(view.transactionId)}
                    aria-label="Copy transaction ID"
                    className="rounded p-1 text-slate-500 hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-brand-600 dark:hover:bg-slate-700"
                  >
                    {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                  </button>
                </dd>
              </div>
            </dl>

            <button
              type="button"
              autoFocus
              onClick={onClose}
              className="mt-6 w-full rounded-full bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              Done
            </button>
          </div>
        )}

        {view.kind === "failed" && (
          <div role="alert">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 16 }}
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-500/20"
            >
              <X className="h-9 w-9 text-red-600 dark:text-red-400" strokeWidth={3} />
            </motion.div>
            <h2 id="pay-title" className="mt-5 text-lg font-bold text-navy dark:text-white">
              Payment not completed
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{view.message}</p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-full border-2 border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Close
              </button>
              <button
                type="button"
                autoFocus
                onClick={onRetry}
                className="w-full rounded-full bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              >
                Try again
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
