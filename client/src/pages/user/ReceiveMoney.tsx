import { Copy } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";

export default function ReceiveMoney() {
  const { user } = useAuth();
  const { showToast } = useToast();

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      showToast("Copied to clipboard");
    } catch {
      showToast("Could not copy. Please copy it manually.", "error");
    }
  }

  const rows = [
    { label: "Email", value: user?.email ?? "" },
    { label: "Mobile number", value: user?.phone ?? "" },
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Receive Money</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Share these details, or send a payment request. Anyone on PaySync can pay you using either one.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <p className="text-sm text-slate-500 dark:text-slate-400">Account holder</p>
        <p className="text-lg font-semibold text-slate-900 dark:text-white">{user?.name}</p>

        <div className="mt-5 space-y-3">
          {rows.map(({ label, value }) => (
            <div
              key={label}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 dark:border-slate-800"
            >
              <div className="min-w-0">
                <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
                <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{value || "Not added"}</p>
              </div>
              {value && (
                <button
                  onClick={() => copy(value)}
                  className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  aria-label={`Copy ${label}`}
                >
                  <Copy className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        <p className="mt-4 text-xs text-slate-500 dark:text-slate-500">
          Demo app. All payments are simulated.
        </p>
      </div>

      <Link
        to="/requests"
        className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 text-sm font-semibold text-navy shadow-sm transition hover:border-brand-400 dark:border-slate-800 dark:bg-slate-900 dark:text-brand-300"
      >
        Payment Requests: request money or approve pending ones
        <span aria-hidden="true">&rarr;</span>
      </Link>
    </div>
  );
}
