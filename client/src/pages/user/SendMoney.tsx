import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { getErrorMessage } from "../../api/client";
import { getWalletRequest, lookupRecipientRequest, sendMoneyRequest } from "../../api/wallet";
import { Button } from "../../components/ui/Button";
import { ErrorBanner } from "../../components/ui/ErrorBanner";
import { useToast } from "../../hooks/useToast";
import { formatCurrency } from "../../utils/format";
import { validateAmount } from "../../utils/validation";

type Step = "form" | "confirm" | "success";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[6-9]\d{9}$/;

export default function SendMoney() {
  const { showToast } = useToast();
  const [params] = useSearchParams();
  const [balance, setBalance] = useState<number | null>(null);
  const [step, setStep] = useState<Step>("form");
  // Prefill from "Send again" links (?to=email). Only a valid email or mobile number is accepted.
  const [to, setTo] = useState(() => {
    const q = (params.get("to") ?? "").trim();
    return EMAIL_RE.test(q) || PHONE_RE.test(q) ? q : "";
  });
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [receiverName, setReceiverName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const idemKey = useRef(crypto.randomUUID());

  useEffect(() => {
    let cancelled = false;
    getWalletRequest()
      .then((w) => {
        if (!cancelled) setBalance(Number(w.balance));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const amountValue = Number(amount);

  async function handleContinue(e: FormEvent) {
    e.preventDefault();
    setError("");

    const target = to.trim();
    const validTarget = target.includes("@") ? EMAIL_RE.test(target) : PHONE_RE.test(target);
    if (!validTarget) {
      setError("Enter a valid email or 10-digit mobile number");
      return;
    }
    const problem = validateAmount(amountValue, 1, 50000);
    if (problem) {
      setError(problem);
      return;
    }
    if (balance !== null && amountValue > balance) {
      setError("Insufficient balance. Add money to your wallet first.");
      return;
    }

    setBusy(true);
    try {
      const name = await lookupRecipientRequest(target);
      setReceiverName(name);
      setStep("confirm");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirm() {
    setError("");
    setBusy(true);
    try {
      const result = await sendMoneyRequest(
        { to: to.trim(), amount: amountValue, note: note.trim() || undefined },
        idemKey.current,
      );
      setBalance(Number(result.balance));
      setStep("success");
      showToast(`${formatCurrency(amountValue)} sent to ${result.receiver.name}`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function backToEdit() {
    idemKey.current = crypto.randomUUID();
    setError("");
    setStep("form");
  }

  function reset() {
    idemKey.current = crypto.randomUUID();
    setTo("");
    setAmount("");
    setNote("");
    setReceiverName("");
    setError("");
    setStep("form");
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy dark:text-white">Send Money</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Send demo money to another PaySync user.
          {balance !== null && <span className="ml-2">Available: {formatCurrency(balance)}</span>}
        </p>
      </div>

      {step === "form" && (
        <form onSubmit={handleContinue} className="space-y-4">
          <ErrorBanner message={error} />
          <label htmlFor="to" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Recipient email or mobile
          </label>
          <input
            id="to"
            name="to"
            placeholder="rahul@test.com or 9123456780"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            required
          />
          <label htmlFor="amount" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Amount (₹)
          </label>
          <input
            id="amount"
            name="amount"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="1"
            placeholder="Enter amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          <label htmlFor="note" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Note (optional)
          </label>
          <input
            id="note"
            name="note"
            maxLength={100}
            placeholder="Dinner, rent, ..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <Button type="submit" loading={busy}>
            Continue
          </Button>
        </form>
      )}

      {step === "confirm" && (
        <div className="space-y-5">
          <h2 className="text-base font-semibold text-navy dark:text-white">Confirm payment</h2>
          <ErrorBanner message={error} />
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">To</dt>
              <dd className="text-right font-medium text-navy dark:text-white">
                {receiverName}
                <span className="block text-xs font-normal text-slate-500 dark:text-slate-400">{to.trim()}</span>
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Amount</dt>
              <dd className="text-lg font-bold text-navy dark:text-white">{formatCurrency(amountValue)}</dd>
            </div>
            {note.trim() && (
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Note</dt>
                <dd className="text-right text-navy dark:text-white">{note.trim()}</dd>
              </div>
            )}
          </dl>
          <div className="space-y-2">
            <Button type="button" onClick={handleConfirm} loading={busy}>
              Confirm & send
            </Button>
            <button type="button" onClick={backToEdit} disabled={busy} className="flex w-full items-center justify-center rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
              Edit details
            </button>
          </div>
        </div>
      )}

      {step === "success" && (
        <div className="space-y-5">
          <svg className="h-14 w-14 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} />
          <h2 className="mt-4 text-xl font-bold text-navy dark:text-white">Payment successful</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {formatCurrency(amountValue)} sent to {receiverName}
          </p>
          {balance !== null && (
            <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">
              New balance: <span className="font-semibold">{formatCurrency(balance)}</span>
            </p>
          )}
          <div className="mt-6 w-full space-y-2">
            <Button type="button" onClick={reset} className="w-full">
              Send another
            </Button>
            <a href="/transactions" className="flex w-full items-center justify-center rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition:hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300">
              View transactions
            </a>
          </div>
        </div>
      )}
    </div>
  );
}