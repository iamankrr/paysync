import { Landmark, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { addBankRequest, removeBankRequest, setDefaultBankRequest } from "../../api/banking";
import { getErrorMessage } from "../../api/client";
import { Button } from "../ui/Button";
import { ErrorBanner } from "../ui/ErrorBanner";
import { Input } from "../ui/Input";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import type { BankAccount } from "../../types/banking";

interface Props {
  banks: BankAccount[];
  onChanged: () => void;
}

export function LinkedBanks({ banks, onChanged }: Props) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [adding, setAdding] = useState(false);
  const [bankName, setBankName] = useState("");
  const [holderName, setHolderName] = useState(user?.name ?? "");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const [defaultingId, setDefaultingId] = useState<string | null>(null);

  function reset() {
    setAdding(false);
    setBankName("");
    setAccountNumber("");
    setIfsc("");
    setError("");
  }

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await addBankRequest({ bankName, holderName, accountNumber, ifsc });
      showToast("Bank account linked");
      reset();
      onChanged();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove(id: string) {
    setRemoving(true);
    try {
      await removeBankRequest(id);
      showToast("Bank account removed");
      setConfirmId(null);
      onChanged();
    } catch (err) {
      showToast(getErrorMessage(err));
    } finally {
      setRemoving(false);
    }
  }

  async function handleDefault(id: string) {
    setDefaultingId(id);
    try {
      await setDefaultBankRequest(id);
      showToast("Default bank account updated");
      onChanged();
    } catch (err) {
      showToast(getErrorMessage(err));
    } finally {
      setDefaultingId(null);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-navy dark:text-white">Linked banks</h2>
        {!adding && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-brand-600 px-3.5 py-1.5 text-sm font-semibold text-brand-600 transition hover:bg-brand-50 dark:border-brand-400 dark:text-brand-300 dark:hover:bg-brand-500/10"
          >
            <Plus className="h-4 w-4" /> Link bank
          </button>
        )}
      </div>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Sandbox only. We keep just the last 4 digits of your account number.
      </p>

      {adding && (
        <form onSubmit={handleAdd} className="mt-4 space-y-3">
          <ErrorBanner message={error} />
          <Input label="Bank name" name="bankName" value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="For example HDFC Bank" maxLength={40} required />
          <Input label="Account holder name" name="holderName" value={holderName} onChange={(e) => setHolderName(e.target.value)} maxLength={60} required />
          <Input
            label="Account number"
            name="accountNumber"
            inputMode="numeric"
            autoComplete="off"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, "").slice(0, 18))}
            placeholder="9 to 18 digits"
            required
          />
          <Input
            label="IFSC code"
            name="ifsc"
            autoComplete="off"
            value={ifsc}
            onChange={(e) => setIfsc(e.target.value.toUpperCase().slice(0, 11))}
            placeholder="HDFC0001234"
            required
          />
          <div className="flex gap-2">
            <Button type="submit" loading={saving}>
              Link account
            </Button>
            <Button type="button" variant="outline" onClick={reset}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
        {banks.length === 0 && !adding && (
          <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No bank linked yet. Link one to withdraw money.
          </p>
        )}
        {banks.map((b) => (
          <div key={b.id} className="flex items-center gap-3 py-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
              <Landmark className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <span className="truncate">
                  {b.bankName} ••{b.last4}
                </span>
                {b.isDefault && (
                  <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                    Default
                  </span>
                )}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {b.holderName} · {b.ifsc}
              </p>
            </div>
            {!b.isDefault && confirmId !== b.id && (
              <button
                type="button"
                disabled={defaultingId !== null}
                onClick={() => void handleDefault(b.id)}
                className="shrink-0 rounded-full border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {defaultingId === b.id ? "Saving..." : "Make default"}
              </button>
            )}
            {confirmId === b.id ? (
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  disabled={removing}
                  onClick={() => void handleRemove(b.id)}
                  className="rounded-full bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                >
                  Remove
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmId(null)}
                  className="rounded-full border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  Keep
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmId(b.id)}
                aria-label={`Remove ${b.bankName} account`}
                className="shrink-0 rounded-full p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
