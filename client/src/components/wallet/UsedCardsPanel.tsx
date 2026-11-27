import { CreditCard, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { getErrorMessage } from "../../api/client";
import { listUsedCardsRequest, removeUsedCardRequest } from "../../api/payments";
import { useToast } from "../../hooks/useToast";
import type { UsedCard } from "../../types/payments";
import { ErrorBanner } from "../ui/ErrorBanner";

interface Props {
  /** Change this number to make the panel reload (e.g. after a new payment) */
  reloadKey?: number;
}

export function UsedCardsPanel({ reloadKey = 0 }: Props) {
  const { showToast } = useToast();
  const [cards, setCards] = useState<UsedCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState("");

  const load = useCallback(async () => {
    try {
      setCards(await listUsedCardsRequest());
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  async function remove(card: UsedCard) {
    setRemoving(card.id);
    try {
      await removeUsedCardRequest(card.id);
      setCards((list) => list.filter((c) => c.id !== card.id));
      showToast(`${card.network} ••${card.last4} removed`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setRemoving("");
    }
  }

  return (
    <>
      <h2 className="text-base font-semibold text-navy dark:text-white">Cards used to pay</h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Only the brand and last 4 digits are kept. Full card details stay inside Razorpay's secure window.
      </p>
      <div className="mt-3">
        <ErrorBanner message={error} />
        {loading ? (
          <p className="py-4 text-sm text-slate-500 dark:text-slate-400">Loading…</p>
        ) : cards.length === 0 ? (
          <p className="py-4 text-center text-sm text-slate-500 dark:text-slate-400">
            No cards yet. Pay with a card in Add money or Send Money and it will show up here.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {cards.map((c) => (
              <li key={c.id} className="flex items-center gap-3 py-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/10">
                  <CreditCard className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-navy dark:text-white">
                    {c.network} ••{c.last4}
                    {c.cardType && (
                      <span className="ml-2 text-xs font-normal capitalize text-slate-500 dark:text-slate-400">
                        {c.cardType}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Used {c.useCount} {c.useCount === 1 ? "time" : "times"}, last on{" "}
                    {new Date(c.lastUsedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void remove(c)}
                  disabled={removing === c.id}
                  aria-label={`Remove ${c.network} card ending ${c.last4}`}
                  className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-brand-600 disabled:opacity-60 dark:hover:bg-red-500/10"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
