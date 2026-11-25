import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

export interface SetupStep {
  label: string;
  done: boolean;
  to: string;
}

const R = 22;
const C = 2 * Math.PI * R;

export function SetupProgress({ steps }: { steps: SetupStep[] }) {
  const [open, setOpen] = useState(false);
  const doneCount = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);
  if (!next) return null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(0,48,135,0.04),0_6px_18px_rgba(0,48,135,0.05)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-4 rounded-2xl p-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600 sm:p-5"
      >
        <span className="relative flex h-12 w-12 shrink-0 items-center justify-center">
          <svg viewBox="0 0 52 52" className="h-12 w-12 -rotate-90" aria-hidden="true">
            <circle cx="26" cy="26" r={R} fill="none" strokeWidth="4" className="stroke-slate-200 dark:stroke-slate-700" />
            <circle
              cx="26"
              cy="26"
              r={R}
              fill="none"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - doneCount / steps.length)}
              className="stroke-brand-600 dark:stroke-brand-400"
            />
          </svg>
          <span className="absolute text-xs font-bold text-navy dark:text-white">
            {doneCount}/{steps.length}
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold text-navy dark:text-white">Set up your account</span>
          <span className="block truncate text-sm text-slate-600 dark:text-slate-300">Next: {next.label}</span>
        </span>
        <ChevronDown className={`h-5 w-5 shrink-0 text-slate-500 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>

      {open && (
        <ul className="space-y-1 border-t border-slate-100 px-4 py-3 dark:border-slate-800 sm:px-5">
          {steps.map((s) => (
            <li key={s.label}>
              {s.done ? (
                <span className="flex items-center gap-3 rounded-xl px-2 py-2 text-sm text-slate-500 dark:text-slate-400">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  <span className="line-through">{s.label}</span>
                </span>
              ) : (
                <Link
                  to={s.to}
                  className="flex items-center gap-3 rounded-xl px-2 py-2 text-sm font-semibold text-navy hover:bg-slate-50 dark:text-white dark:hover:bg-slate-800"
                >
                  <span className="h-6 w-6 rounded-full border-2 border-slate-300 dark:border-slate-600" />
                  {s.label}
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
