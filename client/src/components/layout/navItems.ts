import {
  ArrowDownToLine,
  ArrowLeftRight,
  Bell,
  Building2,
  CalendarClock,
  CreditCard,
  HandCoins,
  LayoutDashboard,
  Link2,
  PiggyBank,
  QrCode,
  Receipt,
  Repeat,
  Send,
  Settings,
  ShieldCheck,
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
  { label: "Home", path: "/dashboard", icon: LayoutDashboard },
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
  { label: "Scheduled Payments", path: "/scheduled", icon: CalendarClock },
  { label: "AI Finance Assistant", path: "/ai-assistant", icon: Sparkles },
  { label: "Merchant Dashboard", path: "/merchant/dashboard", icon: Building2 },
  { label: "QR Codes", path: "/merchant/qr-codes", icon: QrCode },
  { label: "Payment Links", path: "/merchant/payment-links", icon: Link2 },
  { label: "Settlements", path: "/merchant/settlements", icon: CreditCard },
  { label: "Admin Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
  { label: "User Management", path: "/admin/users", icon: Users },
  { label: "Merchant Approvals", path: "/admin/merchants", icon: Building2 },
  { label: "System Transactions", path: "/admin/transactions", icon: ArrowLeftRight },
  { label: "Audit Log", path: "/admin/audit", icon: ShieldCheck },
  { label: "Notifications", path: "/notifications", icon: Bell },
  { label: "Profile & Settings", path: "/settings", icon: Settings },
];
