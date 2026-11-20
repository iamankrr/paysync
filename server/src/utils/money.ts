const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

export function formatInr(amount: number): string {
  return inr.format(amount);
}

// "OTHER_EXPENSE" -> "Other expense", "ALL" -> "Overall"
export function categoryLabel(category: string): string {
  if (category === "ALL") return "Overall";
  const text = category.replace(/_/g, " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}
