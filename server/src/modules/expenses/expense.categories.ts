export const EXPENSE_CATEGORIES = [
  "FOOD",
  "GROCERIES",
  "TRANSPORT",
  "SHOPPING",
  "BILLS",
  "RENT",
  "ENTERTAINMENT",
  "HEALTH",
  "EDUCATION",
  "TRAVEL",
  "SUBSCRIPTIONS",
  "OTHER_EXPENSE",
] as const;

export const INCOME_CATEGORIES = ["SALARY", "FREELANCE", "GIFT", "INVESTMENT", "OTHER_INCOME"] as const;

export const ALL_CATEGORIES = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES] as const;

export const PAYMENT_METHODS = ["CASH", "UPI", "CARD", "NET_BANKING", "WALLET"] as const;

export type FlowTypeName = "INCOME" | "EXPENSE";
export type CategoryName = (typeof ALL_CATEGORIES)[number];

export function categoryMatchesType(type: FlowTypeName, category: string): boolean {
  const list: readonly string[] = type === "INCOME" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  return list.includes(category);
}

// Rule-based auto-categorization. Order matter karta hai: pehla match jeetega
const EXPENSE_RULES: { category: CategoryName; keywords: string[] }[] = [
  { category: "SUBSCRIPTIONS", keywords: ["netflix", "spotify", "prime", "hotstar", "youtube premium", "subscription", "chatgpt", "claude"] },
  { category: "FOOD", keywords: ["swiggy", "zomato", "restaurant", "cafe", "coffee", "pizza", "burger", "dominos", "mcdonald", "kfc", "biryani", "lunch", "dinner", "breakfast", "chai", "snacks"] },
  { category: "GROCERIES", keywords: ["blinkit", "zepto", "bigbasket", "instamart", "grocery", "vegetable", "vegetables", "fruits", "milk", "dmart"] },
  { category: "TRANSPORT", keywords: ["uber", "ola", "rapido", "metro", "bus", "petrol", "diesel", "fuel", "cab", "auto", "parking", "fastag"] },
  { category: "TRAVEL", keywords: ["flight", "train", "irctc", "hotel", "makemytrip", "goibibo", "trip"] },
  { category: "SHOPPING", keywords: ["amazon", "flipkart", "myntra", "ajio", "meesho", "clothes", "shoes", "mall"] },
  { category: "BILLS", keywords: ["electricity", "water bill", "gas", "recharge", "jio", "airtel", "broadband", "wifi", "bill", "postpaid"] },
  { category: "RENT", keywords: ["rent", "pg", "hostel", "maintenance"] },
  { category: "ENTERTAINMENT", keywords: ["movie", "cinema", "pvr", "inox", "bookmyshow", "concert", "game", "gaming", "party"] },
  { category: "HEALTH", keywords: ["pharmacy", "medicine", "doctor", "hospital", "medplus", "apollo", "gym", "clinic", "dental"] },
  { category: "EDUCATION", keywords: ["course", "udemy", "coursera", "tuition", "fees", "books", "exam"] },
];

const INCOME_RULES: { category: CategoryName; keywords: string[] }[] = [
  { category: "SALARY", keywords: ["salary", "stipend", "payroll"] },
  { category: "FREELANCE", keywords: ["freelance", "client", "project", "consulting"] },
  { category: "GIFT", keywords: ["gift", "birthday", "shagun"] },
  { category: "INVESTMENT", keywords: ["interest", "dividend", "mutual fund", "profit"] },
];

export function suggestCategory(description: string | undefined, type: FlowTypeName): CategoryName {
  const fallback: CategoryName = type === "INCOME" ? "OTHER_INCOME" : "OTHER_EXPENSE";
  if (!description) return fallback;

  const normalized = ` ${description.toLowerCase().replace(/[^a-z0-9 ]/g, " ")} `;
  const rules = type === "INCOME" ? INCOME_RULES : EXPENSE_RULES;

  for (const rule of rules) {
    if (rule.keywords.some((kw) => normalized.includes(` ${kw} `))) {
      return rule.category;
    }
  }
  return fallback;
}
