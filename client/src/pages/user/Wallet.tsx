import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listBanksRequest } from "../../api/banking";
import { getErrorMessage } from "../../api/client";
import { getTransactionsRequest, getWalletRequest } from "../../api/wallet";
import { ErrorBanner } from "../../components/ui/ErrorBanner";
import { ListSkeleton } from "../../components/ui/ListSkeleton";
import { TransactionRow } from "../../components/ui/TransactionRow";
import { AddMoneyCard } from "../../components/wallet/AddMoneyCard";
import { VirtualCardPanel } from "../../components/wallet/VirtualCardPanel";
import { UsedCardsPanel } from "../../components/wallet/UsedCardsPanel";
import { LinkedBanks } from "../../components/wallet/LinkedBanks";
import { WithdrawCard } from "../../components/wallet/WithdrawCard";
import type { BankAccount } from "../../types/banking";
import type { TransactionItem, WalletInfo } from "../../types/wallet";
import { formatCurrency } from "../../utils/format";

const cardClass = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900";

export default function Wallet() {
  const [wallet, setWallet] = useState<WalletInfo | null>(null);
  const [recent, setRecent] = useState<TransactionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [cardsVersion, setCardsVersion] = useState(0);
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy dark:text-white">My Wallet</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Add money with Razorpay (test mode), withdraw to a linked bank and see your latest activity.
        </p>
      </div>

      <ErrorBanner message={loadError} />

      {/* Wallet Balance Card */}
      <div className="rounded-2xl bg-gradient-to-br from-brand-600 via-brand-700 to-brand-800 p-6 shadow-[0_4px_24px_rgba(0,112,224,0.25)]">
        <p className="text-sm text-brand-100">Available balance</p>
        <p className="mt-2 text-4xl font-bold text-white">{loading ? "—" : formatCurrency(wallet?.balance ?? 0)}</p>
        <p className="mt-3 text-xs text-brand-200">Test mode: payments use Razorpay test keys. No real money moves in PaySync.</p>
      </div>

      <VirtualCardPanel />

      <div className={cardClass}>
        <UsedCardsPanel reloadKey={cardsVersion} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className={cardClass}>
          <AddMoneyCard
            onPaid={() => {
              void load();
              setTimeout(() => setCardsVersion((v) => v + 1), 1500);
            }}
          />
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