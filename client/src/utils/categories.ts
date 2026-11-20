import {
  Briefcase,
  Building2,
  Car,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Laptop,
  Plane,
  Receipt,
  Repeat,
  ShoppingBag,
  ShoppingBasket,
  Tag,
  TrendingUp,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import type { ExpenseCategory, FlowType, PaymentMethod } from "../types/expense";

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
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
];

export const INCOME_CATEGORIES: ExpenseCategory[] = [
  "SALARY",
  "FREELANCE",
  "GIFT",
  "INVESTMENT",
  "OTHER_INCOME",
];

export const CATEGORY_META: Record<ExpenseCategory, { label: string; icon: LucideIcon }> = {
  FOOD: { label: "Food & Dining", icon: Utensils },
  GROCERIES: { label: "Groceries", icon: ShoppingBasket },
  TRANSPORT: { label: "Transport", icon: Car },
  SHOPPING: { label: "Shopping", icon: ShoppingBag },
  BILLS: { label: "Bills & Recharge", icon: Receipt },
  RENT: { label: "Rent", icon: Building2 },
  ENTERTAINMENT: { label: "Entertainment", icon: Film },
  HEALTH: { label: "Health", icon: HeartPulse },
  EDUCATION: { label: "Education", icon: GraduationCap },
  TRAVEL: { label: "Travel", icon: Plane },
  SUBSCRIPTIONS: { label: "Subscriptions", icon: Repeat },
  OTHER_EXPENSE: { label: "Other expense", icon: Tag },
  SALARY: { label: "Salary", icon: Briefcase },
  FREELANCE: { label: "Freelance", icon: Laptop },
  GIFT: { label: "Gift", icon: Gift },
  INVESTMENT: { label: "Investment", icon: TrendingUp },
  OTHER_INCOME: { label: "Other income", icon: Tag },
};

export const PAYMENT_METHODS: PaymentMethod[] = ["UPI", "CARD", "CASH", "NET_BANKING", "WALLET"];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  UPI: "UPI",
  CARD: "Card",
  CASH: "Cash",
  NET_BANKING: "Net banking",
  WALLET: "Wallet",
};

export function categoriesFor(type: FlowType): ExpenseCategory[] {
  return type === "INCOME" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

export function defaultCategory(type: FlowType): ExpenseCategory {
  return type === "INCOME" ? "OTHER_INCOME" : "OTHER_EXPENSE";
}
