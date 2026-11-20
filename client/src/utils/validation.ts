export function validateAmount(value: number, min: number, max: number): string | null {
  if (!Number.isFinite(value) || value <= 0) return "Enter a valid amount";
  if (value < min) return `Minimum amount is ₹${min}`;
  if (value > max) return `Maximum amount is ₹${max.toLocaleString("en-IN")}`;
  if (Math.round(value * 100) / 100 !== value) return "Amount can have at most 2 decimal places";
  return null;
}
