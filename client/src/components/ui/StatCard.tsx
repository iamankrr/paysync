import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

type Accent = "brand" | "success" | "danger" | "warn" | "emerald" | "sky" | "rose" | "amber";

interface StatCardProps {
  title: string;
  value: string;
  note: string;
  icon: LucideIcon;
  accent?: Accent;
  /** Navy gradient hero card (used for the wallet balance) */
  featured?: boolean;
  /** Optional link under the note, e.g. "Set a budget" */
  action?: { label: string; to: string };
}

const accentClasses: Record<Accent, string> = {
  brand: "bg-brand-100 text-navy dark:bg-brand-500/15 dark:text-brand-300",
  success: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
  danger: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400",
  warn: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
  // old names from earlier pages
  emerald: "bg-brand-100 text-navy dark:bg-brand-500/15 dark:text-brand-300",
  sky: "bg-brand-100 text-navy dark:bg-brand-500/15 dark:text-brand-300",
  rose: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400",
  amber: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
};

export function StatCard({ title, value, note, icon: Icon, accent = "brand", featured = false, action }: StatCardProps) {
  if (featured) {
    return (
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy to-brand-600 p-5 text-white shadow-[0_8px_24px_rgba(0,48,135,0.25)]">
        <div className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full bg-white/10" />
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-white/80">{title}</p>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
            <Icon className="h-5 w-5 text-white" />
          </div>
        </div>
        <p className="mt-3 truncate text-3xl font-bold tracking-tight">{value}</p>
        <p className="mt-1 text-xs text-white/70">{note}</p>
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,48,135,0.04),0_6px_18px_rgba(0,48,135,0.05)] transition hover:shadow-[0_8px_24px_rgba(0,48,135,0.10)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${accentClasses[accent]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <p className="mt-3 truncate text-2xl font-bold tracking-tight text-navy dark:text-white">{value}</p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{note}</p>
      {action && (
        <Link to={action.to} className="mt-2 inline-block text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300">
          {action.label}
        </Link>
      )}
    </div>
  );
}
