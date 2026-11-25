import { X, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

interface Props {
  title: string;
  description: string;
  to: string;
  /** Feature card: big CTA text and an illustration. Without it the card is a compact row. */
  cta?: string;
  illustration?: ReactNode;
  icon?: LucideIcon;
  onClose?: () => void;
}

const shell =
  "relative rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(0,48,135,0.04),0_6px_18px_rgba(0,48,135,0.05)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none";

export function ActionCard({ title, description, to, cta, illustration, icon: Icon, onClose }: Props) {
  const close = onClose && (
    <button
      type="button"
      onClick={onClose}
      aria-label={`Dismiss ${title}`}
      className="absolute right-3 top-3 z-10 rounded-full p-1.5 text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-brand-600 dark:text-slate-400 dark:hover:bg-slate-800"
    >
      <X className="h-4 w-4" />
    </button>
  );

  if (cta) {
    return (
      <div className={`${shell} p-5 sm:p-6`}>
        {close}
        <h2 className="pr-8 text-lg font-semibold text-navy dark:text-white">{title}</h2>
        <p className="mt-1 max-w-sm text-sm text-slate-600 dark:text-slate-300">{description}</p>
        <div className="mt-6 flex items-end justify-between gap-4">
          <Link
            to={to}
            className="text-base font-bold text-navy hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 dark:text-white"
          >
            {cta}
          </Link>
          {illustration}
        </div>
      </div>
    );
  }

  return (
    <div className={shell}>
      {close}
      <Link
        to={to}
        className="flex items-center gap-4 rounded-2xl p-4 pr-10 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600 dark:hover:bg-slate-800/60 sm:p-5"
      >
        {Icon && (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-navy dark:bg-brand-500/15 dark:text-brand-300">
            <Icon className="h-5 w-5" />
          </span>
        )}
        <span className="min-w-0">
          <span className="block text-base font-semibold text-navy dark:text-white">{title}</span>
          <span className="block text-sm text-slate-600 dark:text-slate-300">{description}</span>
        </span>
      </Link>
    </div>
  );
}
