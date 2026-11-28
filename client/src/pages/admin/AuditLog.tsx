import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { ACTION_LABELS, RISKY, getAuditLogRequest, type AdminAuditEvent } from "../../api/audit";
import { getErrorMessage } from "../../api/client";
import { formatDateTime } from "../../utils/format";

const field =
  "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white";

export default function AuditLog() {
  const [items, setItems] = useState<AdminAuditEvent[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [action, setAction] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    getAuditLogRequest({ page, action: action || undefined, email: email || undefined })
      .then((d) => {
        if (cancelled) return;
        setItems(d.items);
        setTotalPages(d.pagination.totalPages);
        setTotal(d.pagination.total);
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
  }, [page, action, email]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Audit Log</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Security and money events across PaySync. Passwords and PINs are never stored here.
        </p>
      </div>

      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setEmail(emailInput.trim());
        }}
      >
        <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
          Event
          <select
            className={`${field} mt-1 block`}
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All events</option>
            {Object.entries(ACTION_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
          User email
          <input
            className={`${field} mt-1 block`}
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="user@example.com"
          />
        </label>
        <button type="submit" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
          Filter
        </button>
      </form>

      {error && <div className="text-red-500">{error}</div>}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <div className="p-8 text-center">
            <Loader2 className="mx-auto animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No events found.</p>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700">
                <th className="p-4 text-left text-sm font-medium text-slate-500">Time</th>
                <th className="p-4 text-left text-sm font-medium text-slate-500">User</th>
                <th className="p-4 text-left text-sm font-medium text-slate-500">Event</th>
                <th className="p-4 text-left text-sm font-medium text-slate-500">IP</th>
              </tr>
            </thead>
            <tbody>
              {items.map((e) => (
                <tr key={e.id} className="border-b border-slate-100 dark:border-slate-800">
                  <td className="whitespace-nowrap p-4 text-sm text-slate-600 dark:text-slate-400">{formatDateTime(e.createdAt)}</td>
                  <td className="p-4 text-sm">
                    {e.user ? (
                      <>
                        <span className="font-medium">{e.user.name}</span>
                        <span className="block text-xs text-slate-500">{e.user.email}</span>
                      </>
                    ) : (
                      <span className="text-slate-400">unknown</span>
                    )}
                  </td>
                  <td className="p-4 text-sm">
                    <span className={RISKY.has(e.action) ? "font-semibold text-red-600" : ""}>
                      {ACTION_LABELS[e.action] ?? e.action}
                    </span>
                    {typeof e.metadata?.amount === "number" && <span className="text-slate-500"> · ₹{e.metadata.amount}</span>}
                  </td>
                  <td className="p-4 font-mono text-xs text-slate-500">{e.ip ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-50 dark:border-slate-700"
          >
            Previous
          </button>
          <span className="text-slate-500">
            Page {page} of {totalPages} · {total} events
          </span>
          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-50 dark:border-slate-700"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
