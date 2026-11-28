import { CalendarClock } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { getErrorMessage, setPaymentPin } from "../../api/client";
import { getPinStatusRequest } from "../../api/pin";
import {
  cancelScheduleRequest,
  createScheduleRequest,
  listSchedulesRequest,
  pauseScheduleRequest,
  resumeScheduleRequest,
  type ScheduleFrequency,
  type ScheduledPayment,
} from "../../api/schedules";
import { Button } from "../../components/ui/Button";
import { ErrorBanner } from "../../components/ui/ErrorBanner";
import { ListSkeleton } from "../../components/ui/ListSkeleton";
import { useToast } from "../../hooks/useToast";
import { formatCurrency, formatDateTime } from "../../utils/format";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[6-9]\d{9}$/;

const card = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900";
const field =
  "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:[color-scheme:dark]";
const ghost =
  "rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800";

const FREQ_LABEL: Record<ScheduleFrequency, string> = { ONCE: "One time", WEEKLY: "Every week", MONTHLY: "Every month" };
const STATUS_STYLE: Record<ScheduledPayment["status"], string> = {
  ACTIVE: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  PAUSED: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  COMPLETED: "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300",
  CANCELLED: "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300",
};

// datetime-local ko "min" dene ke liye (abhi + 2 minute, local time)
function minLocal(): string {
  const d = new Date(Date.now() + 2 * 60_000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export default function ScheduledPayments() {
  const { showToast } = useToast();
  const [items, setItems] = useState<ScheduledPayment[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [frequency, setFrequency] = useState<ScheduleFrequency>("MONTHLY");
  const [startAt, setStartAt] = useState("");
  const [pin, setPin] = useState("");
  const [hasPin, setHasPin] = useState(false);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [rowBusy, setRowBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await listSchedulesRequest());
      setLoadError("");
    } catch (err) {
      setLoadError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
    getPinStatusRequest()
      .then((s) => setHasPin(s.hasPin))
      .catch(() => undefined);
  }, [load]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    const target = to.trim();
    const validTarget = target.includes("@") ? EMAIL_RE.test(target) : PHONE_RE.test(target);
    if (!validTarget) return setFormError("Enter a valid email or 10-digit mobile number");
    const value = Number(amount);
    if (!Number.isFinite(value) || value < 1 || value > 50000) return setFormError("Amount must be between ₹1 and ₹50,000");
    if (Math.abs(Math.round(value * 100) - value * 100) > 1e-6) return setFormError("At most 2 decimal places");
    if (!startAt) return setFormError("Choose when the first payment should go");
    const when = new Date(startAt);
    if (Number.isNaN(when.getTime()) || when.getTime() < Date.now() + 60_000) {
      return setFormError("Start time must be at least 1 minute from now");
    }
    if (hasPin && !/^\d{4}$/.test(pin)) return setFormError("Enter your 4-digit payment PIN");

    setBusy(true);
    try {
      setPaymentPin(hasPin ? pin : null);
      await createScheduleRequest({
        to: target,
        amount: value,
        note: note.trim() || undefined,
        frequency,
        startAt: when.toISOString(),
      });
      showToast("Payment scheduled");
      setTo("");
      setAmount("");
      setNote("");
      setStartAt("");
      setPin("");
      await load();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setPaymentPin(null);
      setBusy(false);
    }
  }

  async function act(id: string, run: () => Promise<void>, done: string) {
    setRowBusy(id);
    try {
      await run();
      showToast(done);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setRowBusy(null);
      await load();
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy dark:text-white">Scheduled Payments</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Send money automatically on a date, every week or every month, from your wallet. Your daily send limit still
          applies, and the wallet needs enough balance on the day.
        </p>
      </div>

      <form onSubmit={submit} className={`${card} space-y-3`} noValidate>
        <h2 className="text-base font-semibold text-navy dark:text-white">New scheduled payment</h2>
        <ErrorBanner message={formError} />
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
          Recipient email or mobile
          <input className={field} value={to} onChange={(e) => setTo(e.target.value)} placeholder="rahul.demo@paysync.app" autoComplete="off" />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            Amount (₹)
            <input className={field} type="number" inputMode="decimal" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            Repeat
            <select className={field} value={frequency} onChange={(e) => setFrequency(e.target.value as ScheduleFrequency)}>
              {(Object.keys(FREQ_LABEL) as ScheduleFrequency[]).map((f) => (
                <option key={f} value={f}>
                  {FREQ_LABEL[f]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
          First payment on
          <input className={field} type="datetime-local" min={minLocal()} value={startAt} onChange={(e) => setStartAt(e.target.value)} />
        </label>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
          Note (optional)
          <input className={field} maxLength={80} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Rent, pocket money..." />
        </label>
        {hasPin && (
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            Payment PIN
            <input
              className={field}
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
            />
          </label>
        )}
        <Button type="submit" loading={busy}>
          Schedule payment
        </Button>
      </form>

      <ErrorBanner message={loadError} />
      <div className="space-y-3">
        {items === null ? (
          <ListSkeleton rows={3} />
        ) : items.length === 0 ? (
          <div className={`${card} flex flex-col items-center py-8 text-center`}>
            <CalendarClock className="h-9 w-9 text-slate-400" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-navy dark:text-white">No scheduled payments yet</p>
          </div>
        ) : (
          items.map((s) => {
            const busyRow = rowBusy === s.id;
            return (
              <div key={s.id} className={card}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-navy dark:text-white">
                      {formatCurrency(s.amount)} to {s.recipient.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {FREQ_LABEL[s.frequency]}
                      {s.note ? ` · ${s.note}` : ""}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[s.status]}`}>
                    {s.status.charAt(0) + s.status.slice(1).toLowerCase()}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                  {s.status === "ACTIVE" && <>Next payment: {formatDateTime(s.nextRunAt)}</>}
                  {s.status === "PAUSED" && "Paused. No payment will go until you resume it."}
                  {s.status === "COMPLETED" && "Done."}
                  {s.runCount > 0 && <span className="text-slate-500"> · sent {s.runCount} time{s.runCount === 1 ? "" : "s"}</span>}
                </p>
                {s.lastError && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">Last attempt failed: {s.lastError}</p>
                )}
                {(s.status === "ACTIVE" || s.status === "PAUSED") && (
                  <div className="mt-3 flex gap-2">
                    {s.status === "ACTIVE" ? (
                      <button type="button" className={ghost} disabled={busyRow} onClick={() => void act(s.id, () => pauseScheduleRequest(s.id), "Paused")}>
                        Pause
                      </button>
                    ) : (
                      <button type="button" className={ghost} disabled={busyRow} onClick={() => void act(s.id, () => resumeScheduleRequest(s.id), "Resumed")}>
                        Resume
                      </button>
                    )}
                    <button
                      type="button"
                      className={ghost}
                      disabled={busyRow}
                      onClick={() => {
                        if (window.confirm("Cancel this scheduled payment?")) void act(s.id, () => cancelScheduleRequest(s.id), "Cancelled");
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
