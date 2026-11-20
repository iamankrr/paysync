import { Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { CategoryBreakdown } from "../../types/expense";
import { CATEGORY_META } from "../../utils/categories";
import { formatCurrency } from "../../utils/format";
import { CATEGORY_COLORS, TOOLTIP_STYLE } from "./chartTheme";

interface CategoryDonutProps {
  items: CategoryBreakdown[];
  total: string;
}

export function CategoryDonut({ items, total }: CategoryDonutProps) {
  const data = items.map((c, i) => ({
    name: CATEGORY_META[c.category].label,
    value: Number(c.total),
    percent: c.percent,
    fill: CATEGORY_COLORS[i % CATEGORY_COLORS.length],
  }));

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative h-56 w-56 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(value) => formatCurrency(Number(value))} />
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="62%"
              outerRadius="92%"
              paddingAngle={2}
              stroke="none"
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xs text-slate-500 dark:text-slate-400">Total spent</span>
          <span className="text-base font-bold text-slate-900 dark:text-white">{formatCurrency(total)}</span>
        </div>
      </div>

      <ul className="w-full flex-1 space-y-2">
        {data.map((d) => (
          <li key={d.name} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2 text-slate-700 dark:text-slate-300">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: d.fill }} />
              <span className="truncate">{d.name}</span>
            </span>
            <span className="shrink-0 text-slate-500 dark:text-slate-400">
              {formatCurrency(d.value)} · {d.percent}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
