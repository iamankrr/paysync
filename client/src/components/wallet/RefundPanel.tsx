import { Undo2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { getErrorMessage, setPaymentPin } from "../../api/client";
import { getPinStatusRequest } from "../../api/pin";
import { getRefundInfoRequest, refundRequest, type RefundInfo } from "../../api/refunds";
import { useToast } from "../../hooks/useToast";
import { formatCurrency } from "../../utils/format";

const field =
  "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white";

interface Props {
  txnId: string;
  onDone?: () => void;
}

export function RefundPanel({ txnId, onDone }: Props) {
  const { showToast } = useToast();
  const [info, setInfo] = useState<RefundInfo | null>(null);
  const [hasPin, setHasPin] = useState(false);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const idemKey = useRef(crypto.randomUUID());

  useEffect(() => {
    let cancelled = false;
    getRefundInfoRequest(txnId)
      .then((i) => {
        if (!cancelled) setInfo(i);
      })
      .catch(() => undefined); // not refundable (too old, not yours): panel stays hidden
    getPinStatusRequest()
      .then((s) => {
        if (!cancelled) setHasPin(s.hasPin);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [txnId]);

  if (!info) return null;
  const remaining = Number(info.remaining);
  const refunded = Number(info.refunded);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const value = amount.trim() === "" ? remaining : Number(amount);
    if (!Number.isFinite(value) || value < 0.01 || value > remaining) {
      setError(`Enter an amount between ₹0.01 and ${formatCurrency(remaining)}`);
      return;
    }
    if (Math.abs(Math.round(value * 100) - value * 100) > 1e-6) {
      setError("Amount can have at most 2 decimal places");
      return;
    }
    if (hasPin && !/^\d{4}$/.test(pin)) {
      setError("Enter your 4-digit payment PIN");
      return;
    }
    setBusy(true);
    try {
      setPaymentPin(hasPin ? pin : null);
      await refundRequest(
        { transactionId: txnId, amount: value, reason: reason.trim() || undefined },
        idemKey.current,
      );
      idemKey.current = crypto.randomUUID();
      showToast(`${formatCurrency(value)} refunded to ${info?.payerName ?? "payer"}`);
      setOpen(false);
      setAmount("");
      setReason("");
      setPin("");
      setInfo(await getRefundInfoRequest(txnId));
      onDone?.();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPaymentPin(null);
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 rounded-xl border border-slate-200 p-4 text-sm dark:border-slate-800">
      <p className="text-slate-600 dark:text-slate-300">
        {refunded > 0 && <>Refunded so far {formatCurrency(refunded)}. </>}
        {info.refundable ? <>You can still refund up to {formatCurrency(remaining)}.</> : "This payment is fully refunded."}
      </p>
      {info.refundable && !open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-3 inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Undo2 className="h-4 w-4" aria-hidden="true" /> Refund to {info.payerName}
        </button>
      )}
      {open && (
        <form onSubmit={submit} className="mt-3 space-y-3">
          {error && (
            <p role="alert" className="text-red-600 dark:text-red-400">
              {error}
            </p>
          )}
          <label className="block font-medium text-slate-700 dark:text-slate-300">
            Amount (₹), blank = full {formatCurrency(remaining)}
            <input
              className={field}
              type="number"
              inputMode="decimal"
              step="0.01"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                idemKey.current = crypto.randomUUID();
              }}
            />
          </label>
          <label className="block font-medium text-slate-700 dark:text-slate-300">
            Reason (optional)
            <input className={field} maxLength={80} value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
          {hasPin && (
            <label className="block font-medium text-slate-700 dark:text-slate-300">
              Payment PIN
              <input
                className={field}
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              />
            </label>
          )}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-brand-600 px-4 py-2 font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {busy ? "Refunding…" : "Send refund"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
