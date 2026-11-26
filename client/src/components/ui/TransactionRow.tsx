import { ArrowDownLeft, ArrowUpRight, Landmark, PlusCircle, type LucideIcon } from "lucide-react";
import type { TransactionItem } from "../../types/wallet";
import { formatCurrency, formatDateTime } from "../../utils/format";

function describe(txn: TransactionItem): { title: string; icon: LucideIcon } {
  const isCredit = txn.direction === "CREDIT";
  if (txn.type === "TOPUP") {
    return { title: "Added to wallet", icon: PlusCircle };
  }
  if (txn.type === "WITHDRAWAL") {
    return { title: txn.note?.startsWith("Withdrawal to") ? txn.note : "Withdrawal to bank", icon: Landmark };
  }
  if (txn.type === "REFUND") {
    return {
      title: isCredit ? `Refund from ${txn.counterparty}` : `Refund to ${txn.counterparty}`,
      icon: isCredit ? ArrowDownLeft : ArrowUpRight,
    };
  }
  return {
    title: isCredit ? `Received from ${txn.counterparty}` : `Sent to ${txn.counterparty}`,
    icon: isCredit ? ArrowDownLeft : ArrowUpRight,
  };
}

export function transactionTitle(txn: TransactionItem): string {
  return describe(txn).title;
}

interface Props {
  txn: TransactionItem;
  /** When given, the whole row is a button that opens the details */
  onSelect?: (txn: TransactionItem) => void;
}

export function TransactionRow({ txn, onSelect }: Props) {
  const isCredit = txn.direction === "CREDIT";
  const { title, icon: Icon } = describe(txn);

  const body = (
    <>
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
          isCredit
            ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
            : "bg-brand-100 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300"
        }`}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{title}</p>
        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
          {txn.note && txn.type !== "WITHDRAWAL" ? `${txn.note.replace(/^Simulated/, "Demo")} · ` : ""}
          {formatDateTime(txn.createdAt)}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p
          className={`text-sm font-bold tabular-nums ${
            isCredit ? "text-emerald-600 dark:text-emerald-400" : "text-brand-600 dark:text-brand-300"
          }`}
        >
          {isCredit ? "+" : "-"}
          {formatCurrency(txn.amount)}
        </p>
        {txn.status === "PENDING" && <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">Pending</p>}
        {txn.status === "FAILED" && <p className="text-xs font-semibold text-red-600 dark:text-red-400">Failed</p>}
      </div>
    </>
  );

  if (!onSelect) return <div className="flex items-center gap-3 py-3.5">{body}</div>;

  return (
    <button
      type="button"
      onClick={() => onSelect(txn)}
      aria-label={`${title}, ${formatCurrency(txn.amount)}. Open details`}
      className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-xl px-2 py-3.5 text-left transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-brand-600 dark:hover:bg-slate-800/60"
    >
      {body}
    </button>
  );
}
