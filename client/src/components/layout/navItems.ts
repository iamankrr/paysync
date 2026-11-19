import {
  ArrowDownToLine,
  ArrowLeftRight,
  Bell,
  CreditCard,
  HandCoins,
  LayoutDashboard,
  PiggyBank,
  Receipt,
  Repeat,
  Send,
  Settings,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
}

export const userNavItems: NavItem[] = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { label: "My Wallet", path: "/wallet", icon: Wallet },
  { label: "Send Money", path: "/send", icon: Send },
  { label: "Receive Money", path: "/receive", icon: ArrowDownToLine },
  { label: "Payment Requests", path: "/requests", icon: HandCoins },
  { label: "Transactions", path: "/transactions", icon: ArrowLeftRight },
  { label: "Split Bills", path: "/split", icon: Receipt },
  { label: "My Groups", path: "/groups", icon: Users },
  { label: "Expenses", path: "/expenses", icon: CreditCard },
  { label: "Analytics", path: "/analytics", icon: TrendingUp },
  { label: "Budget Manager", path: "/budget", icon: PiggyBank },
  { label: "Subscription Tracker", path: "/subscriptions", icon: Repeat },
  { label: "AI Finance Assistant", path: "/ai-assistant", icon: Sparkles },
  { label: "Notifications", path: "/notifications", icon: Bell },
  { label: "Profile & Settings", path: "/settings", icon: Settings },
];
