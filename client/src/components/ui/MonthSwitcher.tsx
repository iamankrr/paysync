import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatMonth } from "../../utils/format";
import { addMonths, currentMonth } from "../../utils/months";

interface MonthSwitcherProps {
  month: string;
  onChange: (month: string) => void;
}

const arrowClass =
  "rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800";

export function MonthSwitcher({ month, onChange }: MonthSwitcherProps) {
  const atCurrent = month >= currentMonth();

  return (
    <div className="flex items-center gap-2">
      <button onClick={() => onChange(addMonths(month, -1))} className={arrowClass} aria-label="Previous month">
        <ChevronLeft className="h-4 w-4" />
      </button>
      <span className="min-w-36 text-center text-sm font-semibold text-slate-900 dark:text-white">
        {formatMonth(month)}
      </span>
      <button
        onClick={() => onChange(addMonths(month, 1))}
        disabled={atCurrent}
        className={arrowClass}
        aria-label="Next month"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
