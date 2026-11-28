import axios from "axios";
import { ArrowDownLeft, ArrowUpRight, Loader2, SendHorizontal } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  cancelRequestApi,
  createRequestApi,
  declineRequestApi,
  listRequestsApi,
  payRequestApi,
} from "../../api/requests";
import { setPaymentPin } from "../../api/client";
import { getPinStatusRequest } from "../../api/pin";
import { useToast } from "../../hooks/useToast";
import type { PaymentRequestItem, RequestStatus } from "../../types/requests";

type Box = "incoming" | "outgoing";

const inr = (v: string | number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 }).format(Number(v));

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function errorMessage(e: unknown, fallback: string): string {
  if (axios.isAxiosError(e)) {
    const m = (e.response?.data as { message?: string } | undefined)?.message;
    if (m) return m;
  }
  return fallback;
}

const STATUS_STYLE: Record<RequestStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  PAID: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  DECLINED: "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300",
  CANCELLED: "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300",
};

const card = "rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900";
const field =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-white";
const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60";
const btnGhost =
  "inline-flex items-center justify-center rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800";

export default function RequestsPanel() {
  const { showToast } = useToast();

  const [from, setFrom] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [box, setBox] = useState<Box>("incoming");
  const [items, setItems] = useState<PaymentRequestItem[]>([]);
  const [pendingIncoming, setPendingIncoming] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [hasPin, setHasPin] = useState(false);
  const [pin, setPin] = useState("");

  useEffect(() => {
    getPinStatusRequest()
      .then((st) => setHasPin(st.hasPin))
      .catch(() => undefined);
  }, []);

  const load = useCallback(async (which: Box) => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await listRequestsApi(which);
      setItems(data.requests);
      setPendingIncoming(data.pendingIncoming);
    } catch (e) {
      setLoadError(errorMessage(e, "Could not load requests"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(box);
    setConfirmId(null);
  }, [box, load]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    const value = Number(amount);
    if (from.trim().length < 3) return setFormError("Enter the email or mobile number of the person who should pay");
    if (!Number.isFinite(value) || value < 1 || value > 50000) return setFormError("Amount must be between ₹1 and ₹50,000");
    if (Math.round(value * 100) !== value * 100 && Math.abs(Math.round(value * 100) - value * 100) > 1e-6)
      return setFormError("Amount can have at most 2 decimal places");

    setSubmitting(true);
    try {
      const created = await createRequestApi({ from: from.trim(), amount: value, note: note.trim() || undefined });
      showToast(`Request for ${inr(created.amount)} sent to ${created.payer.name}`);
      setFrom("");
      setAmount("");
      setNote("");
      if (box === "outgoing") await load("outgoing");
      else setBox("outgoing");
    } catch (err) {
      setFormError(errorMessage(err, "Could not send the request"));
    } finally {
      setSubmitting(false);
    }
  }

  async function act(id: string, run: () => Promise<string>) {
    setBusyId(id);
    try {
      showToast(await run());
    } catch (err) {
      showToast(errorMessage(err, "Something went wrong"), "error");
    } finally {
      setBusyId(null);
      setConfirmId(null);
      setPin("");
      await load(box);
    }
  }

  const pay = (r: PaymentRequestItem) =>
    act(r.id, async () => {
      setPaymentPin(hasPin ? pin : null);
      try {
        await payRequestApi(r.id);
      } finally {
        setPaymentPin(null);
      }
      return `Paid ${inr(r.amount)} to ${r.requester.name}`;
    });
  const decline = (r: PaymentRequestItem) =>
    act(r.id, async () => {
      await declineRequestApi(r.id);
      return "Request declined";
    });
  const cancel = (r: PaymentRequestItem) =>
    act(r.id, async () => {
      await cancelRequestApi(r.id);
      return "Request cancelled";
    });

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className={card} noValidate>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Request money</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Ask a PaySync user to pay you. Nothing moves until they approve it.
        </p>

        <div className="mt-4 space-y-3">
          <div>
            <label htmlFor="req-from" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              Ask from (email or mobile)
            </label>
            <input id="req-from" className={field} value={from} onChange={(e) => setFrom(e.target.value)} placeholder="rahul.demo@paysync.app" autoComplete="off" />
          </div>
          <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
            <div>
              <label htmlFor="req-amount" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Amount (₹)
              </label>
              <input id="req-amount" className={field} value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="500" />
            </div>
            <div>
              <label htmlFor="req-note" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Note (optional)
              </label>
              <input id="req-note" className={field} value={note} onChange={(e) => setNote(e.target.value)} maxLength={100} placeholder="Dinner split" />
            </div>
          </div>
        </div>

        {formError && (
          <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
            {formError}
          </p>
        )}

        <button type="submit" disabled={submitting} className={`${btnPrimary} mt-4`}>
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <SendHorizontal className="h-4 w-4" />}
          Send request
        </button>
      </form>

      <div className={card}>
        <div className="flex gap-2" role="tablist" aria-label="Payment requests">
          {(["incoming", "outgoing"] as Box[]).map((b) => (
            <button
              key={b}
              role="tab"
              aria-selected={box === b}
              onClick={() => setBox(b)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                box === b
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              }`}
            >
              {b === "incoming" ? "Requests for me" : "My requests"}
              {b === "incoming" && pendingIncoming > 0 && (
                <span className="ml-2 rounded-full bg-amber-400 px-2 py-0.5 text-xs font-bold text-slate-900">{pendingIncoming}</span>
              )}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-3">
          {loading && <p className="py-6 text-center text-sm text-slate-500">Loading…</p>}
          {!loading && loadError && (
            <div role="alert" className="rounded-lg bg-rose-50 px-3 py-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
              {loadError}{" "}
              <button className="font-semibold underline" onClick={() => load(box)}>
                Try again
              </button>
            </div>
          )}
          {!loading && !loadError && items.length === 0 && (
            <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              {box === "incoming" ? "Nobody has asked you for money yet." : "You have not requested money from anyone yet."}
            </p>
          )}

          {!loading &&
            !loadError &&
            items.map((r) => {
              const other = box === "incoming" ? r.requester : r.payer;
              const busy = busyId === r.id;
              const Icon = box === "incoming" ? ArrowDownLeft : ArrowUpRight;
              return (
                <div key={r.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-300">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {box === "incoming" ? `${other.name} asked you` : `You asked ${other.name}`}
                        </p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">{other.email}</p>
                        {r.note && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">“{r.note}”</p>}
                        <p className="mt-1 text-xs text-slate-400">{when(r.createdAt)}</p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-base font-bold text-slate-900 dark:text-white">{inr(r.amount)}</p>
                      <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[r.status]}`}>
                        {r.status.charAt(0) + r.status.slice(1).toLowerCase()}
                      </span>
                    </div>
                  </div>

                  {r.status === "PENDING" && box === "incoming" && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {confirmId === r.id ? (
                        <>
                          <span className="text-sm text-slate-600 dark:text-slate-300">
                            Pay {inr(r.amount)} to {r.requester.name}?
                          </span>
                          {hasPin && (
                            <input
                              aria-label="Payment PIN"
                              className={`${field} w-32`}
                              type="password"
                              inputMode="numeric"
                              autoComplete="off"
                              maxLength={4}
                              placeholder="PIN"
                              value={pin}
                              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                            />
                          )}
                          <button
                            className={btnPrimary}
                            disabled={busy}
                            onClick={() => {
                              if (hasPin && !/^\d{4}$/.test(pin)) {
                                showToast("Enter your 4-digit payment PIN", "error");
                                return;
                              }
                              void pay(r);
                            }}
                          >
                            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Confirm
                          </button>
                          <button className={btnGhost} disabled={busy} onClick={() => setConfirmId(null)}>
                            Back
                          </button>
                        </>
                      ) : (
                        <>
                          <button className={btnPrimary} disabled={busy} onClick={() => setConfirmId(r.id)}>
                            Pay {inr(r.amount)}
                          </button>
                          <button className={btnGhost} disabled={busy} onClick={() => decline(r)}>
                            Decline
                          </button>
                        </>
                      )}
                    </div>
                  )}

                  {r.status === "PENDING" && box === "outgoing" && (
                    <div className="mt-3">
                      <button className={btnGhost} disabled={busy} onClick={() => cancel(r)}>
                        {busy ? "Cancelling…" : "Cancel request"}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
