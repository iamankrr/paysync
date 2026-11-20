import { AlertTriangle, CheckCircle2, Info, type LucideIcon } from "lucide-react";
import type { InsightItem, InsightType } from "../../types/analytics";

const STYLES: Record<InsightType, { icon: LucideIcon; box: string; iconColor: string }> = {
  success: {
    icon: CheckCircle2,
    box: "border-emerald-500/30 bg-emerald-500/5",
    iconColor: "text-emerald-600 dark:text-emerald-400",
  },
  info: {
    icon: Info,
    box: "border-sky-500/30 bg-sky-500/5",
    iconColor: "text-sky-600 dark:text-sky-400",
  },
  warning: {
    icon: AlertTriangle,
    box: "border-amber-500/40 bg-amber-500/5",
    iconColor: "text-amber-600 dark:text-amber-400",
  },
};

export function InsightCard({ insight }: { insight: InsightItem }) {
  const { icon: Icon, box, iconColor } = STYLES[insight.type];

  return (
    <div className={`flex gap-3 rounded-xl border p-4 ${box}`}>
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-900 dark:text-white">{insight.title}</p>
        <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">{insight.message}</p>
      </div>
    </div>
  );
}
