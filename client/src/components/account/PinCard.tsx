import { KeyRound } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { getErrorMessage } from "../../api/client";
import {
  getPinStatusRequest,
  removePinRequest,
  setLimitRequest,
  setPinRequest,
  type PinStatus,
} from "../../api/pin";
import { Button } from "../ui/Button";
import { ErrorBanner } from "../ui/ErrorBanner";
import { useToast } from "../../hooks/useToast";
import { formatCurrency } from "../../utils/format";

type Mode = "none" | "pin" | "remove" | "limit";

const field =
  "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900";
const outline =
  "rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800";

export function PinCard() {
  const { showToast } = useToast();
  const [status, setStatus] = useState<PinStatus | null>(null);
  const [mode, setMode] = useState<Mode>("none");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [limit, setLimit] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      setStatus(await getPinStatusRequest());
    } catch {
      /* card just stays empty */
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function close() {
    setMode("none");
    setPin("");
    setConfirmPin("");
    setLimit("");
    setPassword("");
    setError("");
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (mode === "pin") {
      if (!/^\d{4}$/.test(pin)) return setError("PIN must be exactly 4 digits");
      if (pin !== confirmPin) return setError("PINs do not match");
    }
    if (mode === "limit") {
      const n = Number(limit);
      if (!status || !Number.isFinite(n) || n < status.minLimit || n > status.maxLimit) {
        return setError(`Enter a limit between ${formatCurrency(status?.minLimit ?? 1000)} and ${formatCurrency(status?.maxLimit ?? 100000)}`);
      }
    }
    if (!password) return setError("Enter your account password to confirm");

    setBusy(true);
    try {
      if (mode === "pin") {
        await setPinRequest(pin, password);
        showToast("Payment PIN saved");
      } else if (mode === "remove") {
        await removePinRequest(password);
        showToast("Payment PIN removed");
      } else if (mode === "limit") {
        await setLimitRequest(Number(limit), password);
        showToast("Daily limit updated");
      }
      close();
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (!status) return null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start gap-3">
        <KeyRound className="mt-0.5 h-5 w-5 text-brand-600" aria-hidden="true" />
        <div className="flex-1">
          <h2 className="text-base font-semibold text-navy dark:text-white">Payment PIN & daily limit</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {status.hasPin
              ? "A 4-digit PIN is asked before every payment. 5 wrong attempts lock it for 15 minutes."
              : "Set a 4-digit PIN to protect every payment you make."}
          </p>
          <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
            Daily limit {formatCurrency(status.dailyLimit)} · sent today {formatCurrency(status.sentToday)} · left{" "}
            <span className="font-semibold">{formatCurrency(status.remainingToday)}</span>
          </p>

          {mode === "none" ? (
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className={outline} onClick={() => setMode("pin")}>
                {status.hasPin ? "Change PIN" : "Set PIN"}
              </button>
              {status.hasPin && (
                <button type="button" className={outline} onClick={() => setMode("remove")}>
                  Remove PIN
                </button>
              )}
              <button type="button" className={outline} onClick={() => setMode("limit")}>
                Change daily limit
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-4 space-y-3">
              <ErrorBanner message={error} />
              {mode === "pin" && (
                <>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                    New 4-digit PIN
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
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Confirm PIN
                    <input
                      className={field}
                      type="password"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={4}
                      value={confirmPin}
                      onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ""))}
                    />
                  </label>
                </>
              )}
              {mode === "limit" && (
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Daily send limit (₹{status.minLimit} to ₹{status.maxLimit})
                  <input
                    className={field}
                    type="number"
                    inputMode="decimal"
                    value={limit}
                    onChange={(e) => setLimit(e.target.value)}
                  />
                </label>
              )}
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Account password
                <input
                  className={field}
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <div className="flex gap-2">
                <Button type="submit" loading={busy}>
                  Save
                </Button>
                <button type="button" className={outline} onClick={close} disabled={busy}>
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
