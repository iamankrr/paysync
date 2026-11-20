import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { MonthlyPoint } from "../../types/analytics";
import { formatCurrency } from "../../utils/format";
import { shortMonth } from "../../utils/months";
import { AXIS_TICK, GRID_STROKE, TOOLTIP_STYLE, compactNumber } from "./chartTheme";

export function MonthlyChart({ months }: { months: MonthlyPoint[] }) {
  const data = months.map((m) => ({
    label: shortMonth(m.month),
    income: Number(m.income),
    expense: Number(m.expense),
  }));

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} strokeOpacity={0.25} vertical={false} />
          <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} />
          <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} width={48} tickFormatter={(v: number) => compactNumber(v)} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            cursor={{ fill: "#94a3b8", fillOpacity: 0.12 }}
            formatter={(value) => formatCurrency(Number(value))}
          />
          <Legend wrapperStyle={{ fontSize: 13, color: "#94a3b8" }} />
          <Bar dataKey="income" name="Income" fill="#38bdf8" radius={4} />
          <Bar dataKey="expense" name="Expenses" fill="#f43f5e" radius={4} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
