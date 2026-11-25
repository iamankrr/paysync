import { Landmark } from "lucide-react";
import { Link } from "react-router-dom";
import type { BankAccount } from "../../types/banking";
import { KebabMenu } from "./KebabMenu";

interface Props {
  loading: boolean;
  /** null when the list could not be loaded */
  banks: BankAccount[] | null;
}

export function BanksAndCards({ loading, banks }: Props) {
  return (
    <section aria-labelledby="banks-cards">
      <div className="flex items-center justify-between">
        <h2 id="banks-cards" className="text-lg font-bold text-navy dark:text-white">
          Banks and cards
        </h2>
        <KebabMenu
          label="Banks and cards options"
          items={[
            { label: "Manage banks", to: "/wallet" },
            { label: "Withdraw to bank", to: "/wallet" },
          ]}
        />
      </div>

      {loading ? (
        <div className="mt-4 h-12 w-full animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" aria-busy="true" />
      ) : banks && banks.length > 0 ? (
        <>
          <ul className="mt-4 space-y-2">
            {banks.slice(0, 3).map((b) => (
              <li key={b.id} className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-700">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-navy dark:bg-brand-500/15 dark:text-brand-300">
                  <Landmark className="h-[18px] w-[18px]" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {b.bankName} ••{b.last4}
                  </span>
                  <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{b.holderName}</span>
                </span>
              </li>
            ))}
          </ul>
          <Link to="/wallet" className="mt-4 inline-block text-base font-bold text-brand-600 hover:underline dark:text-brand-300">
            Manage banks
          </Link>
        </>
      ) : (
        <>
          <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
            {banks === null ? "We could not load your banks right now." : "Link a bank account to withdraw your wallet money."}
          </p>
          <Link to="/wallet" className="mt-4 inline-block text-base font-bold text-brand-600 hover:underline dark:text-brand-300">
            Link a Bank Account
          </Link>
        </>
      )}
    </section>
  );
}
