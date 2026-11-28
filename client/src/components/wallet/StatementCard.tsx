import { Download } from "lucide-react";
import { useState } from "react";
import { downloadStatementRequest } from "../../api/wallet";
import { ErrorBanner } from "../ui/ErrorBanner";
import { useToast } from "../../hooks/useToast";

const dateField =
  "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:[color-scheme:dark]";

function ymd(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

async function blobError(err: unknown): Promise<string> {
  const data = (err as { response?: { data?: unknown } })?.response?.data;
  if (data instanceof Blob) {
    try {
      const body = JSON.parse(await data.text()) as { message?: string };
      if (body.message) return body.message;
    } catch {
      /* fall through */
    }
  }
  return "Could not download the statement. Please try again.";
}

export function StatementCard() {
  const { showToast } = useToast();
  const today = new Date();
  const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
  const [from, setFrom] = useState(ymd(monthAgo));
  const [to, setTo] = useState(ymd(today));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function download() {
    setError("");
    if (!from || !to || from > to) {
      setError("Choose a valid date range");
      return;
    }
    setBusy(true);
    try {
      const blob = await downloadStatementRequest(from, to);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `paysync-statement-${from}-to-${to}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("Statement downloaded");
    } catch (err) {
      setError(await blobError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <h2 className="text-base font-semibold text-navy dark:text-white">Download statement</h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        All your wallet transactions for a date range as a CSV file (opens in Excel / Google Sheets). Up to 1 year.
      </p>
      <div className="mt-3">
        <ErrorBanner message={error} />
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
          From
          <input type="date" className={`${dateField} mt-1 block`} value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
          To
          <input type="date" className={`${dateField} mt-1 block`} value={to} min={from} max={ymd(today)} onChange={(e) => setTo(e.target.value)} />
        </label>
        <button
          type="button"
          onClick={() => void download()}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          {busy ? "Preparing…" : "Download CSV"}
        </button>
      </div>
    </div>
  );
}
