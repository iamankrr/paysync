import { Check, Copy, Eye, EyeOff, Snowflake, Truck } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { getErrorMessage } from "../../api/client";
import { getMyCardRequest, requestPhysicalCardRequest, revealCardRequest, setCardFrozenRequest } from "../../api/cards";
import { useToast } from "../../hooks/useToast";
import type { CardSecrets, VirtualCard } from "../../types/cards";
import { Button } from "../ui/Button";
import { ErrorBanner } from "../ui/ErrorBanner";
import { CardVisual } from "./CardVisual";

const SHOW_SECONDS = 30;
const cardClass = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900";
const actionBtn =
  "flex items-center justify-center gap-2 rounded-full border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800";

export function VirtualCardPanel() {
  const { showToast } = useToast();
  const [card, setCard] = useState<VirtualCard | null>(null);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [secrets, setSecrets] = useState<CardSecrets | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [asking, setAsking] = useState(false);
  const [password, setPassword] = useState("");
  const [passError, setPassError] = useState("");
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    try {
      setCard(await getMyCardRequest());
      setLoadError("");
    } catch (err) {
      setLoadError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Details hide themselves after 30 seconds
  useEffect(() => {
    if (!secrets) return;
    setSecondsLeft(SHOW_SECONDS);
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setSecrets(null);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [secrets]);

  useEffect(() => {
    if (!asking) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAsking(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [asking]);

  async function toggleFreeze() {
    if (!card) return;
    setBusy(true);
    try {
      const next = await setCardFrozenRequest(card.status === "ACTIVE");
      setCard(next);
      if (next.status === "FROZEN") setSecrets(null);
      showToast(next.status === "FROZEN" ? "Card frozen" : "Card unfrozen");
    } catch (err) {
      showToast(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function requestPhysical() {
    setBusy(true);
    try {
      setCard(await requestPhysicalCardRequest());
      showToast("Request recorded. Demo project: no physical card is shipped.");
    } catch (err) {
      showToast(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function submitPassword(e: FormEvent) {
    e.preventDefault();
    setPassError("");
    setBusy(true);
    try {
      setSecrets(await revealCardRequest(password));
      setAsking(false);
      setPassword("");
    } catch (err) {
      setPassError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function copyNumber() {
    if (!secrets) return;
    try {
      await navigator.clipboard.writeText(secrets.number.replace(/\s/g, ""));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      showToast("Copy blocked by the browser");
    }
  }

  if (loadError) {
    return (
      <div className={cardClass}>
        <ErrorBanner message={loadError} />
        <button type="button" onClick={() => void load()} className={`${actionBtn} mt-3`}>
          Try again
        </button>
      </div>
    );
  }

  if (!card) {
    return (
      <div className={cardClass} aria-busy="true">
        <div className="aspect-[1.586/1] w-full max-w-sm animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  const frozen = card.status === "FROZEN";

  return (
    <div className={cardClass}>
      <h2 className="text-base font-semibold text-navy dark:text-white">Your virtual card</h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        A PaySync demo card. It is not a real Visa or Mastercard and cannot be used outside this project.
      </p>

      <div className="mt-5 grid gap-6 md:grid-cols-[minmax(0,24rem)_1fr] md:items-center">
        <CardVisual card={card} secrets={secrets} />

        <div className="space-y-3">
          {secrets ? (
            <>
              <button type="button" onClick={() => setSecrets(null)} className={`${actionBtn} w-full`}>
                <EyeOff className="h-4 w-4" aria-hidden /> Hide details ({secondsLeft}s)
              </button>
              <button type="button" onClick={() => void copyNumber()} className={`${actionBtn} w-full`}>
                {copied ? <Check className="h-4 w-4 text-emerald-600" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                {copied ? "Copied" : "Copy card number"}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setPassError("");
                setAsking(true);
              }}
              disabled={frozen || busy}
              className={`${actionBtn} w-full`}
              title={frozen ? "Unfreeze the card to view details" : undefined}
            >
              <Eye className="h-4 w-4" aria-hidden /> Show card details
            </button>
          )}

          <button type="button" onClick={() => void toggleFreeze()} disabled={busy} className={`${actionBtn} w-full`}>
            <Snowflake className="h-4 w-4" aria-hidden /> {frozen ? "Unfreeze card" : "Freeze card"}
          </button>

          <button type="button" onClick={() => void requestPhysical()} disabled={busy || card.physicalRequested} className={`${actionBtn} w-full`}>
            <Truck className="h-4 w-4" aria-hidden /> {card.physicalRequested ? "Physical card requested" : "Request physical card"}
          </button>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Full number and CVV are never stored. They are shown only after you confirm your password, and hide after {SHOW_SECONDS} seconds.
          </p>
        </div>
      </div>

      {asking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reveal-title"
        >
          <form onSubmit={(e) => void submitPassword(e)} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
            <div>
              <h3 id="reveal-title" className="text-lg font-bold text-navy dark:text-white">
                Confirm it's you
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Enter your PaySync password to view the card details.</p>
            </div>
            <ErrorBanner message={passError} />
            <div>
              <label htmlFor="reveal-password" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Password
              </label>
              <input
                id="reveal-password"
                type="password"
                autoComplete="current-password"
                autoFocus
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => setAsking(false)} className={`${actionBtn} w-full`}>
                Cancel
              </button>
              <Button type="submit" loading={busy}>
                Show details
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
