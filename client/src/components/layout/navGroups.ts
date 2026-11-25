import {
  ArrowDownToLine,
  ArrowLeftRight,
  Building2,
  CreditCard,
  HandCoins,
  LayoutDashboard,
  Link2,
  PiggyBank,
  QrCode,
  Receipt,
  Repeat,
  Send,
  Sparkles,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavLinkItem {
  label: string;
  path: string;
  icon: LucideIcon;
  hint?: string;
  /** Heading shown above this item inside the "More" dropdown */
  section?: string;
}

export interface NavGroup {
  label: string;
  /** Direct link (no dropdown) */
  path?: string;
  /** Dropdown items */
  items?: NavLinkItem[];
  adminOnly?: boolean;
}

// PayPal jaisa: Home, Activity, Send & Request, Wallet, ... Har feature kisi group mein hai
export const navGroups: NavGroup[] = [
  { label: "Home", path: "/dashboard" },
  { label: "Activity", path: "/transactions" },
  {
    label: "Send & Request",
    items: [
      { label: "Send Money", path: "/send", icon: Send, hint: "Pay anyone with email or mobile" },
      { label: "Receive Money", path: "/receive", icon: ArrowDownToLine, hint: "Your details to get paid" },
      { label: "Payment Requests", path: "/requests", icon: HandCoins, hint: "Ask for money or approve requests" },
      { label: "Split Bills", path: "/split", icon: Receipt, hint: "Share expenses with friends" },
      { label: "My Groups", path: "/groups", icon: Users, hint: "Group expenses and settle up" },
    ],
  },
  { label: "Wallet", path: "/wallet" },
  {
    label: "Money Manager",
    items: [
      { label: "Expenses", path: "/expenses", icon: CreditCard, hint: "Track what you spend" },
      { label: "Budget Manager", path: "/budget", icon: PiggyBank, hint: "Set monthly limits" },
      { label: "Subscription Tracker", path: "/subscriptions", icon: Repeat, hint: "Recurring payments" },
      { label: "Analytics", path: "/analytics", icon: TrendingUp, hint: "Spending insights" },
      { label: "AI Finance Assistant", path: "/ai-assistant", icon: Sparkles, hint: "Ask about your money" },
    ],
  },
  {
    label: "Business",
    items: [
      { label: "Merchant Dashboard", path: "/merchant/dashboard", icon: Building2, hint: "Sales and customers" },
      { label: "QR Codes", path: "/merchant/qr-codes", icon: QrCode, hint: "Collect payments in person" },
      { label: "Payment Links", path: "/merchant/payment-links", icon: Link2, hint: "Collect payments online" },
      { label: "Settlements", path: "/merchant/settlements", icon: ArrowLeftRight, hint: "Payouts to your wallet" },
    ],
  },
  {
    label: "Admin",
    adminOnly: true,
    items: [
      { label: "Admin Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
      { label: "User Management", path: "/admin/users", icon: Users },
      { label: "Merchant Approvals", path: "/admin/merchants", icon: Building2 },
      { label: "System Transactions", path: "/admin/transactions", icon: ArrowLeftRight },
    ],
  },
];

export function visibleGroups(role: string | undefined): NavGroup[] {
  return navGroups.filter((g) => !g.adminOnly || role === "ADMIN");
}

export function isPathActive(pathname: string, path: string): boolean {
  return pathname === path || pathname.startsWith(path + "/");
}

export function isGroupActive(pathname: string, g: NavGroup): boolean {
  if (g.path) return isPathActive(pathname, g.path);
  return (g.items ?? []).some((i) => isPathActive(pathname, i.path));
}

// Desktop bar: the five everyday tabs, everything else under "More" so no feature is lost
export function desktopTabs(role: string | undefined): NavGroup[] {
  const groups = visibleGroups(role);
  const find = (label: string) => groups.find((g) => g.label === label);
  const send = find("Send & Request");
  const more: NavLinkItem[] = ["Money Manager", "Business", "Admin"].flatMap((label) =>
    (find(label)?.items ?? []).map((item) => ({ ...item, section: label })),
  );
  const tabs: NavGroup[] = [{ label: "Home", path: "/dashboard" }];
  if (send) tabs.push({ ...send, label: "Send and Request" });
  tabs.push({ label: "Payment Methods", path: "/wallet" });
  tabs.push({ label: "Activity", path: "/transactions" });
  tabs.push({ label: "Help", path: "/info/faq" });
  tabs.push({ label: "More", items: more });
  return tabs;
}
