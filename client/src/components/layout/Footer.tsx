import { Wallet } from "lucide-react";
import { Link } from "react-router-dom";

const main = [
  { label: "Help", to: "/info/faq" },
  { label: "About", to: "/info/about" },
  { label: "Security", to: "/settings" },
];

const legal = [
  { label: "Privacy", to: "/info/privacy" },
  { label: "Terms", to: "/info/terms" },
  { label: "Disclaimer", to: "/info/disclaimer" },
];

const linkClass =
  "text-sm font-medium text-slate-700 hover:text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-brand-600 dark:text-slate-300 dark:hover:text-brand-300";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <Link to="/dashboard" className="flex items-center gap-2" aria-label="PaySync home">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy">
              <Wallet className="h-4 w-4 text-brand-400" />
            </span>
            <span className="text-lg font-bold tracking-tight text-navy dark:text-white">PaySync</span>
          </Link>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
            {main.map((l) => (
              <Link key={l.label} to={l.to} className={linkClass}>
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} PaySync. Demo project, no real money moves.</p>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-1">
            {legal.map((l) => (
              <Link key={l.label} to={l.to} className="hover:text-brand-700 hover:underline dark:hover:text-brand-300">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
