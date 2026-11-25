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
        <h1 className="text-2xl font-bold tracking-tight text-navy-900 dark:text-white">Receive Money</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Share these details, or send a payment request. Anyone on PaySync can pay you using either one.
        </p>
      </div>

      <div className={cardClass}>
        <p className="text-sm text-slate-500 dark:text-slate-400">Account holder</p>
        <p className="text-lg font-semibold text-slate-900 dark:text-white">{user?.name}</p>

        <div className="mt-5 space-y-3">
          {rows.map(({ label, value }) => (
            <div
              key={label}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 dark:border-zinc-800"
            >
              <div className="min-w-0">
                <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
                <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{value || "Not added"}</p>
              </div>
              {value && (
                <button
                  onClick={() => copy(value)}
                  className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-zinc-800"
                  aria-label={`Copy ${label}`}
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 012-2h10a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2h10" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 12a2 2 0 100-4 2 2 0 000 4z" />
                  </svg>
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
        className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 text-sm font-semibold text-navy-900 shadow-sm transition hover:border-primary-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-brand-300"
      >
        Payment Requests: request money or approve pending ones
        <svg className="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
        </svg>
      </Link>
    </div>
  );
}

const cardClass = "rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900";