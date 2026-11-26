import { Wallet, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useDismiss } from "../../hooks/useDismiss";

export function TopPromoBar() {
  const [dismissed, dismiss] = useDismiss("paysync_promo_dismissed");
  if (dismissed) return null;

  return (
    <div className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 text-sm sm:px-6 lg:px-8">
        <p className="flex min-w-0 items-center gap-2 text-slate-700 dark:text-slate-200">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-brand-100 text-navy dark:bg-brand-500/15 dark:text-brand-300">
            <Wallet className="h-3.5 w-3.5" />
          </span>
          <span className="min-w-0">
            PaySync is a portfolio project. Payments run in Razorpay test mode, no real money moves.{" "}
            <Link to="/info/how-it-works" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">
              How it works
            </Link>
          </span>
        </p>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss"
          className="shrink-0 rounded-full p-1.5 text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-brand-600 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
