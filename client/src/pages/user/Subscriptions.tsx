import { AlertTriangle, BellRing, CalendarClock, History, Pencil, Plus, Repeat, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { getErrorMessage } from "../../api/client";
import {
  cancelSubscriptionRequest,
  getSubscriptionHistoryRequest,
  listSubscriptionsRequest,
  paySubscriptionRequest,
} from "../../api/subscriptions";
import { CYCLE_LABEL, SubscriptionFormModal } from "../../components/subscriptions/SubscriptionFormModal";
import { ErrorBanner } from "../../components/ui/ErrorBanner";
import { ListSkeleton } from "../../components/ui/ListSkeleton";
import { Modal } from "../../components/ui/Modal";
import { Select } from "../../components/ui/Select";
import { StatCard } from "../../components/ui/StatCard";
import { useToast } from "../../hooks/useToast";
import type { PaymentMethod } from "../../types/expense";
import type { SubscriptionItem, SubscriptionList, SubscriptionPaymentItem } from "../../types/subscription";
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from "../../utils/categories";
import { formatCurrency, formatDate, formatDateTime } from "../../utils/format";

const cardClass =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900";
const secondaryButton =
  "flex-1 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800";
const iconButton =
  "rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800";

function dueInfo(item: SubscriptionItem): { text: string; cls: string } {
  const d = item.daysUntilDue;
  if (item.status === "CANCELLED" || d === null) {
    return { text: "Cancelled", cls: "text-slate-500 dark:text-slate-400" };
  }
  if (d < 0) {
    return { text: `${-d} ${-d === 1 ? "day" : "days"} overdue`, cls: "text-red-600 dark:text-red-400" };
  }
  if (d === 0) {
    return { text: "Due today", cls: "text-amber-600 dark:text-amber-400" };
  }
  if (d <= 7) {
    return { text: `Due in ${d} ${d === 1 ? "day" : "days"}`, cls: "text-amber-600 dark:text-amber-400" };
  }
  return { text: `In ${d} days`, cls: "text-slate-500 dark:text-slate-400" };
}

function HistoryModal({ item, onClose }: { item: SubscriptionItem; onClose: () => void }) {
  const [rows, setRows] = useState<SubscriptionPaymentItem[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getSubscriptionHistoryRequest(item.id)
      .then((r) => {
        if (!cancelled) setRows(r);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [item.id]);

  return (
    <Modal title={`${item.name} · payment history`} onClose={onClose}>
      <ErrorBanner message={error} />
      {rows === null && !error ? (
        <ListSkeleton rows={3} />
      ) : rows && rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
          No payments recorded yet. Use "Mark as paid" when you pay this subscription.
        </p>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {rows?.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-3 py-3 text-sm">
              <div>
                <p className="font-medium text-slate-900 dark:text-white">For {formatDate(r.dueDate)}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Recorded {formatDateTime(r.paidAt)}</p>
              </div>
              <span className="font-semibold text-slate-900 dark:text-white">{formatCurrency(r.amount)}</span>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}

export default function Subscriptions() {
  const { showToast } = useToast();
  const [data, setData] = useState<SubscriptionList | null>(null);
  const [tab, setTab] = useState<"ACTIVE" | "CANCELLED">("ACTIVE");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [formState, setFormState] = useState<{ item: SubscriptionItem | null } | null>(null);
  const [payTarget, setPayTarget] = useState<SubscriptionItem | null>(null);
  const [payMethod, setPayMethod] = useState<PaymentMethod>("UPI");
  const [cancelTarget, setCancelTarget] = useState<SubscriptionItem | null>(null);
  const [historyTarget, setHistoryTarget] = useState<SubscriptionItem | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    listSubscriptionsRequest()
      .then((d) => {
        if (cancelled) return;
        setData(d);
        setError("");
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
  }, [refreshKey]);

  const reload = () => setRefreshKey((k) => k + 1);

  async function confirmPay() {
    if (!payTarget) return;
    setActionBusy(true);
    try {
      await paySubscriptionRequest(payTarget.id, { dueDate: payTarget.nextPaymentDate, paymentMethod: payMethod });
      showToast(`${payTarget.name} payment recorded`);
      setPayTarget(null);
      reload();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
      setPayTarget(null);
      reload();
    } finally {
      setActionBusy(false);
    }
  }

  async function confirmCancel() {
    if (!cancelTarget) return;
    setActionBusy(true);
    try {
      await cancelSubscriptionRequest(cancelTarget.id);
      showToast(`${cancelTarget.name} cancelled`);
      setCancelTarget(null);
      reload();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setActionBusy(false);
    }
  }

  const summary = data?.summary;
  const items = data?.items ?? [];
  const active = items.filter((i) => i.status === "ACTIVE");
  const cancelled = items.filter((i) => i.status === "CANCELLED");
  const shown = tab === "ACTIVE" ? active : cancelled;
  const reminders = active.filter((i) => i.dueStatus === "OVERDUE" || i.dueStatus === "DUE_SOON");
  const overdue = summary?.overdueCount ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Subscription Tracker</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            See what you pay every month and never miss a renewal.
          </p>
        </div>
        <button
          onClick={() => setFormState({ item: null })}
          className="flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" />
          Add subscription
        </button>
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <ListSkeleton rows={5} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Monthly cost"
              value={formatCurrency(summary?.monthlyCost ?? 0)}
              note={`${summary?.activeCount ?? 0} active ${summary?.activeCount === 1 ? "subscription" : "subscriptions"}`}
              icon={Repeat}
              accent="rose"
            />
            <StatCard
              title="Yearly cost"
              value={formatCurrency(summary?.yearlyCost ?? 0)}
              note="If nothing changes"
              icon={CalendarClock}
              accent="amber"
            />
            <StatCard
              title="Due soon"
              value={String(summary?.dueSoonCount ?? 0)}
              note="In the next 7 days"
              icon={BellRing}
              accent="sky"
            />
            <StatCard
              title="Overdue"
              value={String(overdue)}
              note={overdue > 0 ? "Mark as paid to clear" : "You are all caught up"}
              icon={AlertTriangle}
              accent={overdue > 0 ? "rose" : "emerald"}
            />
          </div>

          {reminders.length > 0 && (
            <div className={cardClass}>
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
                <BellRing className="h-4 w-4 text-amber-500" />
                Upcoming payments
              </h2>
              <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {reminders.map((r) => {
                  const info = dueInfo(r);
                  return (
                    <div key={r.id} className="flex items-center gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{r.name}</p>
                        <p className={`text-xs font-medium ${info.cls}`}>
                          {info.text} · {formatDate(r.nextPaymentDate)}
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">{formatCurrency(r.amount)}</span>
                      <button
                        onClick={() => {
                          setPayMethod("UPI");
                          setPayTarget(r);
                        }}
                        className="rounded-lg border border-emerald-500/40 px-3 py-1.5 text-xs font-medium text-emerald-600 transition hover:bg-emerald-500/10 dark:text-emerald-400"
                      >
                        Mark as paid
                      </button>
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Reminders appear here in the app. Email and push alerts arrive in a later phase.
              </p>
            </div>
          )}

          <div className={cardClass}>
            <div className="flex gap-2">
              {(["ACTIVE", "CANCELLED"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                    tab === t
                      ? "bg-emerald-500 text-slate-950"
                      : "border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  {t === "ACTIVE" ? `Active (${active.length})` : `Cancelled (${cancelled.length})`}
                </button>
              ))}
            </div>

            <div className="mt-3">
              {shown.length === 0 ? (
                <div className="flex flex-col items-center py-10 text-center">
                  <Repeat className="h-10 w-10 text-slate-400" />
                  <p className="mt-3 text-sm font-medium text-slate-900 dark:text-white">
                    {tab === "ACTIVE" ? "No active subscriptions" : "No cancelled subscriptions"}
                  </p>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {tab === "ACTIVE"
                      ? "Add Netflix, Spotify or any recurring payment to track it."
                      : "Subscriptions you cancel will be listed here."}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {shown.map((s) => {
                    const info = dueInfo(s);
                    return (
                      <div key={s.id} className="flex flex-wrap items-center gap-3 py-3">
                        <div className="min-w-0 flex-1 basis-48">
                          <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{s.name}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {formatCurrency(s.amount)} · {CYCLE_LABEL[s.billingCycle]}
                            {s.billingCycle !== "MONTHLY" && ` · about ${formatCurrency(s.monthlyCost)} a month`}
                          </p>
                        </div>
                        <div className="text-right text-xs">
                          {s.status === "ACTIVE" ? (
                            <>
                              <p className="font-medium text-slate-900 dark:text-white">{formatDate(s.nextPaymentDate)}</p>
                              <p className={`font-medium ${info.cls}`}>{info.text}</p>
                            </>
                          ) : (
                            <p className="text-slate-500 dark:text-slate-400">
                              Cancelled {s.cancelledAt ? formatDate(s.cancelledAt) : ""}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          {s.status === "ACTIVE" && (
                            <button
                              onClick={() => {
                                setPayMethod("UPI");
                                setPayTarget(s);
                              }}
                              className="rounded-lg border border-emerald-500/40 px-3 py-1.5 text-xs font-medium text-emerald-600 transition hover:bg-emerald-500/10 dark:text-emerald-400"
                            >
                              Mark as paid
                            </button>
                          )}
                          <button onClick={() => setHistoryTarget(s)} className={iconButton} aria-label={`${s.name} history`}>
                            <History className="h-4 w-4" />
                          </button>
                          {s.status === "ACTIVE" && (
                            <>
                              <button onClick={() => setFormState({ item: s })} className={iconButton} aria-label={`Edit ${s.name}`}>
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => setCancelTarget(s)}
                                className="rounded-lg p-2 text-slate-500 hover:bg-red-500/10 hover:text-red-500 dark:text-slate-400"
                                aria-label={`Cancel ${s.name}`}
                              >
                                <XCircle className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {formState && (
        <SubscriptionFormModal
          key={formState.item?.id ?? "new"}
          initial={formState.item}
          onClose={() => setFormState(null)}
          onSaved={() => {
            setFormState(null);
            reload();
          }}
        />
      )}

      {historyTarget && <HistoryModal item={historyTarget} onClose={() => setHistoryTarget(null)} />}

      {payTarget && (
        <Modal title="Mark as paid?" onClose={() => (actionBusy ? undefined : setPayTarget(null))}>
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {payTarget.name} · <span className="font-semibold">{formatCurrency(payTarget.amount)}</span> due on{" "}
              {formatDate(payTarget.nextPaymentDate)}. This adds an expense in the Subscriptions category and moves the
              next payment date forward by one cycle. It does not move wallet money.
            </p>
            <Select label="Paid via" name="payMethod" value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}>
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {PAYMENT_METHOD_LABELS[m]}
                </option>
              ))}
            </Select>
            <div className="flex gap-2">
              <button onClick={() => setPayTarget(null)} disabled={actionBusy} className={secondaryButton}>
                Cancel
              </button>
              <button
                onClick={confirmPay}
                disabled={actionBusy}
                className="flex-1 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
              >
                {actionBusy ? "Recording..." : "Mark as paid"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {cancelTarget && (
        <Modal title="Cancel this subscription?" onClose={() => (actionBusy ? undefined : setCancelTarget(null))}>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {cancelTarget.name} · {formatCurrency(cancelTarget.amount)} {CYCLE_LABEL[cancelTarget.billingCycle].toLowerCase()}.
            It moves to the Cancelled tab and stops showing in your monthly cost. Your payment history is kept. This
            only updates PaySync, so remember to cancel with the service itself too.
          </p>
          <div className="mt-5 flex gap-2">
            <button onClick={() => setCancelTarget(null)} disabled={actionBusy} className={secondaryButton}>
              Keep it
            </button>
            <button
              onClick={confirmCancel}
              disabled={actionBusy}
              className="flex-1 rounded-lg bg-red-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-400 disabled:opacity-60"
            >
              {actionBusy ? "Cancelling..." : "Cancel subscription"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
