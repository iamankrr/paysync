import { History } from "lucide-react";
import { useEffect, useState } from "react";
import { ACTION_LABELS, RISKY, getMyActivityRequest, type AuditEvent } from "../../api/audit";
import { formatDateTime } from "../../utils/format";

export function ActivityCard() {
  const [items, setItems] = useState<AuditEvent[] | null>(null);

  useEffect(() => {
    getMyActivityRequest()
      .then(setItems)
      .catch(() => setItems([]));
  }, []);

  if (items === null) return null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start gap-3">
        <History className="mt-0.5 h-5 w-5 text-brand-600" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-navy dark:text-white">Recent account activity</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Logins, security changes and payments from your account. If something here is not you, change your
            password and turn on two-factor.
          </p>
          {items.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">No activity recorded yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {items.slice(0, 10).map((e) => (
                <li key={e.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p
                      className={`font-medium ${
                        RISKY.has(e.action) ? "text-red-600 dark:text-red-400" : "text-slate-900 dark:text-white"
                      }`}
                    >
                      {ACTION_LABELS[e.action] ?? e.action}
                      {typeof e.metadata?.amount === "number" && ` · ₹${e.metadata.amount}`}
                    </p>
                    {e.ip && <p className="truncate text-xs text-slate-500 dark:text-slate-400">IP {e.ip}</p>}
                  </div>
                  <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">{formatDateTime(e.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
