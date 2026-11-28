import { useEffect, useRef, useState, type FormEvent } from "react";
import { withdrawRequest } from "../../api/banking";
import { getErrorMessage, setPaymentPin } from "../../api/client";
import { getPinStatusRequest } from "../../api/pin";
import { Button } from "../ui/Button";
import { ErrorBanner } from "../ui/ErrorBanner";
import { useToast } from "../../hooks/useToast";
import type { BankAccount } from "../../types/banking";
import { formatCurrency } from "../../utils/format";
import { validateAmount } from "../../utils/validation";

interface Props {
  banks: BankAccount[];
  balance: string;
  onDone: () => void;
}

const fieldClass =
  "w-full rounded-xl border border-slate-300 bg-white py-3.5 px-4 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500 dark:[color-scheme:dark]";

export function WithdrawCard({ banks, balance, onDone }: Props) {
  const { showToast } = useToast();
  const [chosen, setChosen] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [hasPin, setHasPin] = useState(false);
  const [pin, setPin] = useState("");

  useEffect(() => {
    getPinStatusRequest()
      .then((st) => setHasPin(st.hasPin))
      .catch(() => undefined);
  }, []);
  // Ek intent = ek key. Double-click ya retry par paisa ek hi baar kategi
  const idemKey = useRef(crypto.randomUUID());

  const bankId = banks.some((b) => b.id === chosen) ? chosen : (banks[0]?.id ?? "");

  function changeAmount(value: string) {
    setAmount(value);
    idemKey.current = crypto.randomUUID();
  }

  function changeBank(value: string) {
    setChosen(value);
    idemKey.current = crypto.randomUUID();
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const value = Number(amount);
    const problem = validateAmount(value, 1, 50000);
    if (problem) {
      setError(problem);
      return;
    }
    if (value > Number(balance)) {
      setError("You do not have enough balance for this withdrawal");
      return;
    }
    if (hasPin && !/^\d{4}$/.test(pin)) {
      setError("Enter your 4-digit payment PIN");
      return;
    }
    setSubmitting(true);
    try {
      setPaymentPin(hasPin ? pin : null);
      const result = await withdrawRequest({ amount: value, bankAccountId: bankId }, idemKey.current);
      idemKey.current = crypto.randomUUID();
      setAmount("");
      setPin("");
      showToast(`${formatCurrency(value)} withdrawn to ${result.account.bankName} ••${result.account.last4}`);
      onDone();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPaymentPin(null);
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <h2 className="text-base font-semibold text-navy dark:text-white">Withdraw to bank</h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Demo payout. No real bank transfer happens.
      </p>

      {banks.length === 0 ? (
        <p className="mt-4 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800 dark:bg-brand-500/10 dark:text-brand-200">
          Link a bank account first. Use the “Linked banks” card.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <ErrorBanner message={error} />
          <div>
            <label htmlFor="wd-bank" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              To account
            </label>
            <select id="wd-bank" value={bankId} onChange={(e) => changeBank(e.target.value)} className={fieldClass}>
              {banks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bankName} ••{b.last4}
                  {b.isDefault ? " (default)" : ""}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="wd-amount" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Amount (₹)
            </label>
            <input
              id="wd-amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="1"
              placeholder="Enter amount"
              value={amount}
              onChange={(e) => changeAmount(e.target.value)}
              required
              className={fieldClass}
            />
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Available: {formatCurrency(balance)}. ₹1 to ₹50,000 per withdrawal.
            </p>
          </div>
          {hasPin && (
            <div>
              <label htmlFor="wd-pin" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Payment PIN
              </label>
              <input
                id="wd-pin"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={4}
                placeholder="4-digit PIN"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                className={fieldClass}
              />
            </div>
          )}
          <Button type="submit" loading={submitting} className="w-full">
            Withdraw
          </Button>
        </form>
      )}
    </div>
  );
}
