import { useState } from "react";
import { Link } from "react-router-dom";
import type { TransactionItem } from "../../types/wallet";
import { ListSkeleton } from "../ui/ListSkeleton";
import { TransactionRow } from "../ui/TransactionRow";
import { TransactionDetailModal } from "../ui/TransactionDetailModal";

interface Props {
  loading: boolean;
  items: TransactionItem[];
}

export function RecentActivity({ loading, items }: Props) {
  const [selected, setSelected] = useState<TransactionItem | null>(null);

  return (
    <section
      aria-labelledby="recent-activity"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,48,135,0.04),0_6px_18px_rgba(0,48,135,0.05)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:p-6"
    >
      <h2 id="recent-activity" className="text-lg font-bold text-navy dark:text-white">
        Recent activity
      </h2>
      <div className="mt-3">
        {loading ? (
          <ListSkeleton rows={3} />
        ) : items.length === 0 ? (
          <p className="py-4 text-sm text-slate-600 dark:text-slate-300">
            See when funds come in and go out. Your recent PaySync activity will show up here.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((t) => (
              <TransactionRow key={t.id} txn={t} onSelect={setSelected} />
            ))}
          </div>
        )}
      </div>
      <Link to="/transactions" className="mt-3 inline-block text-base font-bold text-brand-600 hover:underline dark:text-brand-300">
        Show all
      </Link>
      {selected && <TransactionDetailModal txn={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}
