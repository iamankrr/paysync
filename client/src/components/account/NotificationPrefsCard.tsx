import { BellRing } from "lucide-react";
import { useEffect, useState } from "react";
import { getErrorMessage } from "../../api/client";
import { getNotificationPrefsRequest, saveNotificationPrefsRequest, type NotificationPrefs } from "../../api/notificationPrefs";
import { ErrorBanner } from "../ui/ErrorBanner";
import { useToast } from "../../hooks/useToast";

function Toggle({ label, hint, on, disabled, onChange }: { label: string; hint: string; on: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-900 dark:text-white">{label}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!on)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:opacity-60 ${
          on ? "bg-brand-600" : "bg-slate-300 dark:bg-slate-700"
        }`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </div>
  );
}

export function NotificationPrefsCard() {
  const { showToast } = useToast();
  const [prefs, setPrefs] = useState<NotificationPrefs | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getNotificationPrefsRequest()
      .then(setPrefs)
      .catch(() => undefined);
  }, []);

  if (!prefs) return null;

  async function change(next: { moneyReceived: boolean; requests: boolean }) {
    setError("");
    setBusy(true);
    try {
      setPrefs(await saveNotificationPrefsRequest(next));
      showToast("Notification preferences saved");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start gap-3">
        <BellRing className="mt-0.5 h-5 w-5 text-brand-600" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-navy dark:text-white">Notification preferences</h2>
          <div className="mt-2">
            <ErrorBanner message={error} />
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            <Toggle
              label="Money received"
              hint="When someone sends you money"
              on={prefs.moneyReceived}
              disabled={busy}
              onChange={(v) => void change({ moneyReceived: v, requests: prefs.requests })}
            />
            <Toggle
              label="Payment requests"
              hint="New requests, and when your request is paid, declined or cancelled"
              on={prefs.requests}
              disabled={busy}
              onChange={(v) => void change({ moneyReceived: prefs.moneyReceived, requests: v })}
            />
            <Toggle label="Security alerts" hint="PIN, password and two-factor changes. Always on." on disabled onChange={() => undefined} />
          </div>
        </div>
      </div>
    </section>
  );
}
