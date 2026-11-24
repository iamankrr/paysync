import { ArrowLeft, QrCode, ShieldCheck, Sparkles, Wallet, Zap } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

const points = [
  { icon: Zap, title: "Instant wallet transfers", text: "Send and receive money between PaySync wallets in seconds." },
  { icon: ShieldCheck, title: "Checked, not guessed", text: "Every payment is recorded in a double-entry ledger and protected against double charges." },
  { icon: QrCode, title: "QR codes and payment links", text: "Collect payments as a merchant without any extra tools." },
  { icon: Sparkles, title: "Know where your money goes", text: "Budgets, analytics and an AI assistant built into one app." },
];

function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2" aria-label="PaySync home">
      <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${light ? "bg-white/15" : "bg-navy"}`}>
        <Wallet className={`h-5 w-5 ${light ? "text-white" : "text-brand-400"}`} />
      </span>
      <span className={`text-2xl font-bold tracking-tight ${light ? "text-white" : "text-navy dark:text-white"}`}>PaySync</span>
    </Link>
  );
}

// Landing page jaisa hi: left navy-to-blue brand panel, right white form card
export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <aside className="relative hidden w-[46%] max-w-[640px] flex-col justify-between overflow-hidden bg-gradient-to-br from-navy via-[#0a3fa0] to-brand-600 p-12 text-white lg:flex">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-brand-400/20" />

        <div className="relative">
          <Logo light />
        </div>

        <div className="relative">
          <h2 className="text-4xl font-bold leading-tight tracking-tight">Your money, simply moving.</h2>
          <p className="mt-4 max-w-md text-lg text-white/80">
            Send, receive, split and track payments from one secure wallet.
          </p>
          <ul className="mt-10 space-y-5">
            {points.map(({ icon: Icon, title: t, text }) => (
              <li key={t} className="flex items-start gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <Icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block font-semibold">{t}</span>
                  <span className="block text-sm text-white/75">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/60">Demo app. All payments are simulated.</p>
      </aside>

      <main className="flex flex-1 flex-col px-4 py-6 sm:px-8">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <Logo />
          </div>
          <Link
            to="/"
            className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-8">
          <div className="w-full max-w-md">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(0,48,135,0.04),0_16px_48px_rgba(0,48,135,0.08)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:p-9">
              <h1 className="text-2xl font-bold tracking-tight text-navy dark:text-white">{title}</h1>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
              <div className="mt-7">{children}</div>
            </div>
            <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">{footer}</p>
            <p className="mt-3 text-center text-xs text-slate-400 lg:hidden">Demo app. All payments are simulated.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
