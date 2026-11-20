import { PiggyBank, Percent, TrendingDown, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import { getDailySeriesRequest, getInsightsRequest, getMonthlySeriesRequest } from "../../api/analytics";
import { getErrorMessage } from "../../api/client";
import { getSummaryRequest } from "../../api/expenses";
import { CategoryDonut } from "../../components/analytics/CategoryDonut";
import { DailyChart } from "../../components/analytics/DailyChart";
import { InsightCard } from "../../components/analytics/InsightCard";
import { MonthlyChart } from "../../components/analytics/MonthlyChart";
import { ErrorBanner } from "../../components/ui/ErrorBanner";
import { ListSkeleton } from "../../components/ui/ListSkeleton";
import { MonthSwitcher } from "../../components/ui/MonthSwitcher";
import { StatCard } from "../../components/ui/StatCard";
import type { DailySeries, InsightItem, MonthlyPoint } from "../../types/analytics";
import type { MonthlySummary } from "../../types/expense";
import { formatCurrency, formatMonth } from "../../utils/format";
import { currentMonth } from "../../utils/months";

const cardClass =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900";

export default function Analytics() {
  const [month, setMonth] = useState(currentMonth());
  const [daily, setDaily] = useState<DailySeries | null>(null);
  const [monthly, setMonthly] = useState<MonthlyPoint[]>([]);
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [insights, setInsights] = useState<InsightItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    Promise.all([
      getDailySeriesRequest(month),
      getMonthlySeriesRequest(6),
      getSummaryRequest(month),
      getInsightsRequest(month),
    ])
      .then(([d, m, s, i]) => {
        if (cancelled) return;
        setDaily(d);
        setMonthly(m);
        setSummary(s);
        setInsights(i.insights);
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
  }, [month]);

  const income = Number(summary?.income ?? 0);
  const expense = Number(summary?.expense ?? 0);
  const net = Number(summary?.net ?? 0);
  const hasData = income > 0 || expense > 0;
  const savingsRate = income > 0 ? `${((net / income) * 100).toFixed(1)}%` : "—";
  const label = formatMonth(month);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Analytics</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Understand your income, spending and savings habits.
          </p>
        </div>
        <MonthSwitcher month={month} onChange={setMonth} />
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <ListSkeleton rows={5} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Income" value={formatCurrency(income)} note={label} icon={TrendingUp} accent="sky" />
            <StatCard title="Expenses" value={formatCurrency(expense)} note={label} icon={TrendingDown} accent="rose" />
            <StatCard title="Net savings" value={formatCurrency(net)} note="Income minus expenses" icon={PiggyBank} accent="emerald" />
            <StatCard title="Savings rate" value={savingsRate} note="Share of income saved" icon={Percent} accent="amber" />
          </div>

          {!hasData ? (
            <div className={`${cardClass} py-12 text-center`}>
              <p className="text-sm font-medium text-slate-900 dark:text-white">No data for {label}</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Add income and expenses on the Expenses page to see charts here.
              </p>
            </div>
          ) : (
            <>
              <div className={cardClass}>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">Daily spending · {label}</h2>
                <div className="mt-4">{daily && <DailyChart days={daily.days} />}</div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className={cardClass}>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">Income vs expenses</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Last 6 months</p>
                  <div className="mt-4">
                    <MonthlyChart months={monthly} />
                  </div>
                </div>

                <div className={cardClass}>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">Spending by category</h2>
                  <div className="mt-4">
                    {summary && summary.expenseByCategory.length > 0 ? (
                      <CategoryDonut items={summary.expenseByCategory} total={summary.expense} />
                    ) : (
                      <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                        No expenses in {label}.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          <div className={cardClass}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Insights</h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                Rule-based insights
              </span>
            </div>
            <div className="mt-3 grid gap-3 lg:grid-cols-2">
              {insights.map((i) => (
                <InsightCard key={i.id} insight={i} />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
