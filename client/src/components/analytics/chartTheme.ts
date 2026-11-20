export const AXIS_TICK = { fill: "#94a3b8", fontSize: 12 };
export const GRID_STROKE = "#94a3b8";

export const TOOLTIP_STYLE = {
  background: "#0f172a",
  border: "1px solid #334155",
  borderRadius: 12,
  color: "#f1f5f9",
  fontSize: 13,
};

export const CATEGORY_COLORS = [
  "#10b981",
  "#38bdf8",
  "#f43f5e",
  "#f59e0b",
  "#a78bfa",
  "#14b8a6",
  "#fb7185",
  "#60a5fa",
  "#facc15",
  "#34d399",
  "#c084fc",
  "#94a3b8",
];

const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });

export function compactNumber(value: number): string {
  return compact.format(value);
}
