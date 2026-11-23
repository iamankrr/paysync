import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, ShieldCheck, Zap, Users, Bot, PieChart, CheckCircle2, Lock,
  QrCode, Send, ArrowDownToLine, Wallet as WalletIcon, CreditCard, Sparkles
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { motion } from "framer-motion";

export default function Home() {
  const [sendReqTab, setSendReqTab] = useState<"send" | "request">("send");

  return (
    <div className="w-full overflow-hidden bg-white">
      {/* 1. HERO SECTION */}
      <section className="relative bg-[#5CC8F5] pt-24 pb-20 md:pt-32 md:pb-40 text-[#003087] overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-4xl mx-auto space-y-6">
            <h1 className="text-5xl sm:text-7xl font-extrabold tracking-tighter leading-none text-[#003087]">
              Send, Receive & Manage Money Smarter.
            </h1>
            <p className="text-xl sm:text-2xl font-medium text-[#003087]/90 max-w-2xl mx-auto">
              Join millions using PaySync for instant transfers, split bills, smart budgeting, and AI-driven insights.
            </p>
            <div className="flex flex-wrap justify-center gap-4 pt-4">
              <Link to="/signup" className="rounded-full bg-[#003087] px-10 py-4 text-base font-bold text-white shadow-lg transition hover:bg-[#002B80] hover:scale-105">
                Get Started
              </Link>
            </div>
          </div>

          {/* Floating Mockup Hero */}
          <div className="mt-20 relative max-w-3xl mx-auto">
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.8 }}
              className="rounded-3xl bg-white p-4 sm:p-6 shadow-2xl border border-white/50"
            >
              <div className="rounded-2xl bg-slate-900 p-8 text-white h-64 md:h-80 flex items-center justify-center text-xl font-bold">
                [PaySync Wallet Dashboard Mockup]
              </div>
            </motion.div>
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
              className="absolute -top-10 -right-10 rounded-2xl bg-white p-4 shadow-xl border border-slate-100 hidden md:block"
            >
              <p className="text-xs text-slate-500">Received from Rahul</p>
              <p className="font-bold text-emerald-600">₹500.00</p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. FEATURE SECTIONS - Pastel Panels */}
      <section className="py-24 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-20">

          <FeatureSection
            title="Send & receive money in seconds"
            desc="Pay friends, family, or merchants instantly with zero hassle. Multi-layered protection ensures every transaction reaches the right wallet."
            icon={Zap}
            color="bg-blue-50"
            imgPlaceholder="[Send Money Interface Mockup]"
          />

          <FeatureSection
            title="Load your digital wallet effortlessly"
            desc="Store virtual funds securely in your PaySync wallet. Quick top-ups via UPI, Card, or Net Banking mean you are always ready."
            icon={WalletIcon}
            color="bg-emerald-50"
            imgPlaceholder="[Digital Wallet Mockup]"
            reverse
          />

          <FeatureSection
            title="Smart expense tracking & monthly budgets"
            desc="Categorize expenses automatically. Set overall or category-level monthly budgets and receive alerts before you overspend."
            icon={PieChart}
            color="bg-amber-50"
            imgPlaceholder="[Expense Analytics Mockup]"
          />

          <FeatureSection
            title="Split bills & settle up seamlessly"
            desc="Planning a trip or dinner with friends? Create groups, record shared expenses, and let PaySync compute simplified settlements."
            icon={Users}
            color="bg-purple-50"
            imgPlaceholder="[Split Bills Interface Mockup]"
            reverse
          />

          <FeatureSection
            title="Ask anything in English or Hinglish"
            desc="Get instant answers directly from your live PaySync data, powered by our rule-based finance assistant."
            icon={Bot}
            color="bg-orange-50"
            imgPlaceholder="[AI Finance Assistant Chat Mockup]"
          />
        </div>
      </section>

      {/* 3. COMBINED DEEP NAVY SECTION */}
      <section className="bg-[#002B80] py-24 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-16 items-center">
          <div className="space-y-6">
            <h2 className="text-5xl font-extrabold tracking-tight">Send Fast. Spend Smart.</h2>
            <p className="text-xl text-blue-100">Experience modern financial management designed for simplicity, security, and intelligence.</p>
            <div className="grid grid-cols-3 gap-4 pt-6">
              {[ { l: "Instant", v: "100ms" }, { l: "Secure", v: "256-bit" }, { l: "Active", v: "24/7" } ].map(s => (
                <div key={s.l} className="bg-white/10 p-4 rounded-2xl border border-white/10">
                  <p className="text-xs text-blue-200 uppercase">{s.l}</p>
                  <p className="font-bold text-xl">{s.v}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-3xl bg-white/5 p-8 border border-white/10 shadow-2xl">
            <div className="rounded-2xl bg-white p-8 text-slate-900 h-80 flex items-center justify-center font-bold text-xl">
              [Send Money Interface Mockup]
            </div>
          </div>
        </div>
      </section>

      {/* 4. SECURITY SECTION */}
      <section className="py-24 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-extrabold text-center mb-16 text-slate-900">Security you can trust.</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <SecurityCard icon={Lock} title="Encrypted Transactions" desc="All data transmission uses 256-bit encryption. Your financial information is never exposed to third parties." />
            <SecurityCard icon={ShieldCheck} title="Ledger Invariant Audit" desc="System ledger checks ensure total system balance equals zero, guaranteeing absolute transactional integrity." />
            <SecurityCard icon={Zap} title="Fraud Prevention" desc="Idempotency keys prevent duplicate payments while row-locking safeguards against concurrent race conditions." />
          </div>
        </div>
      </section>

      {/* 5. QR CODE SECTION */}
      <section className="py-24 bg-[#5CC8F5]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-12">
          <div className="text-[#003087] space-y-4">
            <h2 className="text-5xl font-extrabold">Your Financial World. All in One App.</h2>
            <p className="text-xl font-medium">Scan to sign up on mobile.</p>
          </div>
          <div className="bg-white p-6 rounded-3xl shadow-xl">
            <QRCodeSVG value={`${window.location.origin}/signup`} size={200} />
          </div>
        </div>
      </section>
    </div>
  );
}

function FeatureSection({ title, desc, icon: Icon, color, imgPlaceholder, reverse }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className={`grid lg:grid-cols-2 gap-12 items-center ${reverse ? "lg:flex-row-reverse" : ""}`}
    >
      <div className={`rounded-[2rem] ${color} p-12 min-h-[400px] flex items-center justify-center text-slate-900 font-bold text-lg shadow-inner`}>
        {imgPlaceholder}
      </div>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-white rounded-2xl shadow-sm"><Icon className="h-6 w-6 text-[#0070E0]" /></div>
          <h2 className="text-4xl font-extrabold text-slate-900 tracking-tight">{title}</h2>
        </div>
        <p className="text-xl text-slate-600">{desc}</p>
        <Link to="/signup" className="inline-flex items-center gap-2 font-bold text-[#0070E0] hover:text-[#003087] text-lg">
          Learn more <ArrowRight className="h-5 w-5" />
        </Link>
      </div>
    </motion.div>
  );
}

function SecurityCard({ icon: Icon, title, desc }: any) {
  return (
    <div className="p-8 rounded-3xl border border-slate-100 hover:border-[#0070E0] hover:shadow-xl transition duration-300">
      <div className="h-14 w-14 rounded-2xl bg-blue-50 flex items-center justify-center text-[#0070E0] mb-6">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="text-2xl font-bold mb-3">{title}</h3>
      <p className="text-slate-600 leading-relaxed">{desc}</p>
    </div>
  );
}
