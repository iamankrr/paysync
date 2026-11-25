import { CreditCard, HandCoins, Landmark, Plus, Receipt, Sparkles, type LucideIcon } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { listBanksRequest } from "../../api/banking";
import { getBudgetStatusRequest, setBudgetRequest } from "../../api/budgets";
import { getErrorMessage } from "../../api/client";
import { getSummaryRequest } from "../../api/expenses";
import { listRequestsApi } from "../../api/requests";
import { getTransactionsRequest, getWalletRequest } from "../../api/wallet";
import { ActionCard } from "../../components/dashboard/ActionCard";
import { AlertBanner } from "../../components/dashboard/AlertBanner";
import { BanksAndCards } from "../../components/dashboard/BanksAndCards";
import { BudgetCard } from "../../components/dashboard/BudgetCard";
import { CategoryBreakdown } from "../../components/dashboard/CategoryBreakdown";
import { RecentActivity } from "../../components/dashboard/RecentActivity";
import { SendAgain, type Contact } from "../../components/dashboard/SendAgain";
import { SetupProgress, type SetupStep } from "../../components/dashboard/SetupProgress";
import { ErrorBanner } from "../../components/ui/ErrorBanner";
import { useAuth } from "../../hooks/useAuth";
import { useDismiss } from "../../hooks/useDismiss";
import { useToast } from "../../hooks/useToast";
import type { BudgetStatus } from "../../types/analytics";
import type { BankAccount } from "../../types/banking";
import type { MonthlySummary } from "../../types/expense";
import type { TransactionItem } from "../../types/wallet";
import { formatCurrency, formatMonth } from "../../utils/format";

const shortcuts: { label: string; to: string; icon: LucideIcon }[] = [
  { label: "Add money", to: "/wallet", icon: Plus },
  { label: "Split bill", to: "/split", icon: Receipt },
  { label: "Add expense", to: "/expenses", icon: CreditCard },
  { label: "AI assistant", to: "/ai-assistant", icon: Sparkles },
];

// Left column is off-white, right is white. The split follows the 3:2 grid inside the centred container.
const SPLIT = "calc((100% - min(100%, 80rem)) / 2 + min(100%, 80rem) * 0.6)";
const splitVars = {
  "--split": `linear-gradient(to right, #F8F7F5 ${SPLIT}, #ffffff 0)`,
  "--split-dark": `linear-gradient(to right, #020617 ${SPLIT}, #0f172a 0)`,
} as CSSProperties;

function ShieldIllustration() {
  return (
    <svg viewBox="0 0 64 72" className="h-20 w-20 shrink-0" aria-hidden="true">
      <path d="M32 4 6 14v20c0 17 11 29 26 34 15-5 26-17 26-34V14L32 4Z" className="fill-brand-600" />
      <circle cx="32" cy="30" r="8" fill="#fff" />
      <path d="M29 36h6l2 14h-10l2-14Z" fill="#fff" />
    </svg>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const firstName = user?.name.split(" ")[0] ?? "";
  const [secureDismissed, dismissSecure] = useDismiss("paysync_secure_card_dismissed");

  const [balance, setBalance] = useState<string | null>(null);
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [budgets, setBudgets] = useState<BudgetStatus | null>(null);
  const [txns, setTxns] = useState<TransactionItem[]>([]);
  const [banks, setBanks] = useState<BankAccount[] | null>(null);
  const [pendingIncoming, setPendingIncoming] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getWalletRequest(),
      getTransactionsRequest({ page: 1, limit: 10 }),
      getSummaryRequest(),
      // These can fail without breaking the rest of the page
      getBudgetStatusRequest().catch(() => null),
      listRequestsApi("incoming").catch(() => null),
      listBanksRequest().catch(() => null),
    ])
      .then(([wallet, t, sum, bud, reqs, bank]) => {
        if (cancelled) return;
        setBalance(wallet.balance);
        setTxns(t.items);
        setSummary(sum);
        setBudgets(bud);
        setPendingIncoming(reqs?.pendingIncoming ?? 0);
        setBanks(bank);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const monthNote = summary ? formatMonth(summary.month) : "This month";
  const overall = budgets?.budgets.find((b) => b.category === "ALL") ?? null;

  async function handleSetBudget(amount: number) {
    await setBudgetRequest("ALL", amount);
    setBudgets(await getBudgetStatusRequest().catch(() => null));
    showToast(`Monthly budget set to ${formatCurrency(amount)}`);
  }

  // People you paid recently, newest first, no repeats
  const contacts: Contact[] = [];
  for (const t of txns) {
    if (t.type !== "TRANSFER" || t.direction !== "DEBIT" || !t.counterparty) continue;
    if (!contacts.some((c) => c.name === t.counterparty)) contacts.push({ name: t.counterparty });
    if (contacts.length === 5) break;
  }

  const hasPhone = Boolean(user?.phone);
  const steps: SetupStep[] = [
    { label: "Create your account", done: true, to: "/dashboard" },
    { label: "Add your mobile number", done: hasPhone, to: "/settings" },
    { label: "Add money to your wallet", done: txns.length > 0 || Number(balance ?? 0) > 0, to: "/wallet" },
    { label: "Link a bank account", done: Boolean(banks && banks.length > 0), to: "/wallet" },
    { label: "Set a monthly budget", done: overall !== null, to: "/budget" },
  ];

  const leftCol = "bg-[#F8F7F5] px-4 py-6 dark:bg-slate-950 sm:px-6 lg:col-span-3 lg:bg-transparent lg:py-8 lg:pl-8 lg:pr-8 dark:lg:bg-transparent";
  const rightCol = "bg-white px-4 py-6 dark:bg-slate-900 sm:px-6 lg:col-span-2 lg:bg-transparent lg:py-8 lg:pl-8 lg:pr-8 dark:lg:bg-transparent";

  return (
    <div>
      {!hasPhone && (
        <AlertBanner
          title="Add your mobile number"
          message="Then friends can send you money using just your number."
          to="/settings"
        />
      )}

      <div style={splitVars} className="lg:[background:var(--split)] dark:lg:[background:var(--split-dark)]">
        <div className="mx-auto grid max-w-7xl lg:grid-cols-5">
          {/* ---------- Left column ---------- */}
          <div className={leftCol}>
            <div className="space-y-4">
              <h1 className="text-2xl font-bold tracking-tight text-navy dark:text-white">Hello, {firstName} 👋</h1>
              <ErrorBanner message={error} />

              {pendingIncoming > 0 && (
                <ActionCard
                  icon={HandCoins}
                  title={`${pendingIncoming} payment ${pendingIncoming === 1 ? "request" : "requests"} waiting`}
                  description="Review and pay or decline."
                  to="/requests"
                />
              )}

              {!secureDismissed && (
                <ActionCard
                  title="Secure your account"
                  description="Use a strong password, and sign out of other devices any time."
                  to="/settings"
                  cta="Review security"
                  illustration={<ShieldIllustration />}
                  onClose={dismissSecure}
                />
              )}

              {!loading && banks && banks.length === 0 && (
                <ActionCard
                  icon={Landmark}
                  title="Link your bank account"
                  description="Needed to withdraw your wallet money."
                  to="/wallet"
                />
              )}

              {!loading && <SetupProgress steps={steps} />}

              <RecentActivity loading={loading} items={txns.slice(0, 5)} />
              <CategoryBreakdown loading={loading} items={summary?.expenseByCategory ?? []} monthLabel={monthNote} />
            </div>
          </div>

          {/* ---------- Right column ---------- */}
          <div className={rightCol}>
            <div className="space-y-8">
              <section
                aria-label="Wallet balance"
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,48,135,0.04),0_6px_18px_rgba(0,48,135,0.05)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:p-6"
              >
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Wallet balance</p>
                <p className="mt-1 truncate text-4xl font-bold tracking-tight text-navy dark:text-white">
                  {loading ? "—" : formatCurrency(balance ?? 0)}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Demo balance · available to send</p>
                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Income · {monthNote}</dt>
                    <dd className="mt-0.5 truncate text-sm font-bold text-emerald-700 dark:text-emerald-400">
                      {loading ? "—" : formatCurrency(summary?.income ?? 0)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Expenses · {monthNote}</dt>
                    <dd className="mt-0.5 truncate text-sm font-bold text-navy dark:text-white">
                      {loading ? "—" : formatCurrency(summary?.expense ?? 0)}
                    </dd>
                  </div>
                </dl>
              </section>

              <div>
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    to="/send"
                    className="flex items-center justify-center rounded-full bg-brand-600 px-6 py-4 text-lg font-bold text-white transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  >
                    Send
                  </Link>
                  <Link
                    to="/requests"
                    className="flex items-center justify-center rounded-full bg-navy px-6 py-4 text-lg font-bold text-white transition hover:bg-[#00266b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy dark:bg-brand-900 dark:hover:bg-brand-800"
                  >
                    Request
                  </Link>
                </div>
                <div className="mt-6 grid grid-cols-4 gap-2">
                  {shortcuts.map(({ label, to, icon: Icon }) => (
                    <Link key={label} to={to} className="group flex flex-col items-center gap-2 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
                      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-navy transition group-hover:bg-brand-600 group-hover:text-white dark:bg-slate-800 dark:text-brand-300">
                        <Icon className="h-6 w-6" />
                      </span>
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">{label}</span>
                    </Link>
                  ))}
                </div>
              </div>

              <BudgetCard
                loading={loading}
                budget={overall}
                net={summary?.net ?? "0"}
                month={summary?.month ?? ""}
                onSetBudget={handleSetBudget}
              />

              <SendAgain loading={loading} contacts={contacts} />
              <BanksAndCards loading={loading} banks={banks} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
