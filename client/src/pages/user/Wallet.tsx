import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { listBanksRequest } from "../../api/banking";
import { getErrorMessage } from "../../api/client";
import { getTransactionsRequest, getWalletRequest, topupRequest } from "../../api/wallet";
import { Button } from "../../components/ui/Button";
import { ErrorBanner } from "../../components/ui/ErrorBanner";
import { ListSkeleton } from "../../components/ui/ListSkeleton";
import { TransactionRow } from "../../components/ui/TransactionRow";
import { LinkedBanks } from "../../components/wallet/LinkedBanks";
import { WithdrawCard } from "../../components/wallet/WithdrawCard";
import { useToast } from "../../hooks/useToast";
import type { BankAccount } from "../../types/banking";
import type { TransactionItem, WalletInfo } from "../../types/wallet";
import { formatCurrency } from "../../utils/format";
import { validateAmount } from "../../utils/validation";

const quickAmounts = [500, 1000, 2000, 5000];
const cardClass = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900";

export default function Wallet() {
  const { showToast } = useToast();
  const [wallet, setWallet] = useState<WalletInfo | null>(null);
  const [recent, setRecent] = useState<TransactionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [amount, setAmount] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  // Ek intent = ek key. Retry/double-click par same key jati hai, paisa ek hi baar judta hai
  const idemKey = useRef(crypto.randomUUID());

  const load = useCallback(async () => {
    try {
      const [w, t, b] = await Promise.all([
        getWalletRequest(),
        getTransactionsRequest({ page: 1, limit: 5 }),
        listBanksRequest(),
      ]);
      setWallet(w);
      setRecent(t.items);
      setBanks(b);
      setLoadError("");
    } catch (err) {
      setLoadError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function changeAmount(value: string) {
    setAmount(value);
    idemKey.current = crypto.randomUUID();
  }

  async function handleTopup(e: FormEvent) {
    e.preventDefault();
    setFormError("");

    const value = Number(amount);
    const problem = validateAmount(value, 1, 50000);
    if (problem) {
      setFormError(problem);
      return;
    }

    setSubmitting(true);
    try {
      await topupRequest(value, idemKey.current);
      idemKey.current = crypto.randomUUID();
      setAmount("");
      showToast(`${formatCurrency(value)} added to your wallet`);
      await load();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy dark:text-white">My Wallet</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Add simulated money, withdraw to a linked bank and see your latest activity.
        </p>
      </div>

      <ErrorBanner message={loadError} />

      {/* Wallet Balance Card */}
      <div className="rounded-2xl bg-gradient-to-br from-brand-600 via-brand-700 to-brand-800 p-6 shadow-[0_4px_24px_rgba(0,112,224,0.25)]">
        <p className="text-sm text-brand-100">Available balance</p>
        <p className="mt-2 text-4xl font-bold text-white">{loading ? "—" : formatCurrency(wallet?.balance ?? 0)}</p>
        <p className="mt-3 text-xs text-brand-200">Simulated money. No real bank or UPI transfer happens in PaySync.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className={cardClass}>
          <h2 className="text-base font-semibold text-navy dark:text-white">Add money</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">₹1 to ₹50,000 per top-up.</p>

          <form onSubmit={handleTopup} className="mt-4 space-y-4">
            <ErrorBanner message={formError} />
            <div className="flex flex-wrap gap-2">
              {quickAmounts.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => changeAmount(String(q))}
                  className="rounded-full border border-slate-200 px-4 py-1.5 text-sm font-medium text-slate-700 transition hover:border-brand-500 hover:bg-brand-50 dark:border-slate-700 dark:text-slate-300"
                >
                  ₹{q.toLocaleString("en-IN")}
                </button>
              ))}
            </div>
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
              onChange={(e) => changeAmount(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 bg-white py-3.5 px-4 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500 dark:[color-scheme:dark]"
            />
            <Button type="submit" loading={submitting} className="w-full">
              Add money
            </Button>
          </form>
        </div>

        <div className={cardClass}>
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-navy dark:text-white">Recent activity</h2>
            <Link to="/transactions" className="text-sm font-semibold text-brand-600 hover:text-brand-700 hover:underline dark:text-brand-300 dark:hover:text-brand-200">
              View all
            </Link>
          </div>
          <div className="mt-3">
            {loading ? (
              <ListSkeleton rows={3} />
            ) : recent.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                No activity yet. Add some money to start.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {recent.map((t) => (
                  <TransactionRow key={t.id} txn={t} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <WithdrawCard banks={banks} balance={wallet?.balance ?? "0"} onDone={() => void load()} />
        <LinkedBanks banks={banks} onChanged={() => void load()} />
      </div>
    </div>
  );
}