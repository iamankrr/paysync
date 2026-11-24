import type { ElementType, ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck, Zap, Users, Bot, PieChart, Lock, Wallet as WalletIcon, Scale } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { motion, useReducedMotion } from "framer-motion";
import PhoneFrame from "../../components/mockups/PhoneFrame";
import Reveal from "../../components/Reveal";
import {
  WalletScreen, BigSendPhone, SendScreen, CardMockup, AnalyticsMockup, SplitMockup, AiChatMockup,
} from "../../components/mockups/Mockups";

function FloatCard({ children, className, delay, reduce }: { children: ReactNode; className: string; delay: number; reduce: boolean }) {
  return (
    <motion.div
      animate={reduce ? undefined : { y: [0, -10, 0] }}
      transition={{ repeat: Infinity, duration: 4, ease: "easeInOut", delay }}
      className={`absolute z-30 hidden rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-xl sm:block ${className}`}
    >
      {children}
    </motion.div>
  );
}

export default function Home() {
  const reduce = useReducedMotion() ?? false;

  return (
    <div className="w-full overflow-hidden bg-white">
      {/* 1. HERO */}
      <section className="relative overflow-hidden bg-[#5CC8F5] pt-20 text-[#003087] md:pt-28">
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl space-y-6 text-center">
            <h1 className="text-5xl font-extrabold leading-none tracking-tighter sm:text-7xl">Send, Receive & Manage Money Smarter.</h1>
            <p className="mx-auto max-w-2xl text-xl font-medium text-[#003087]/90 sm:text-2xl">
              Instant transfers, split bills, smart budgeting and an AI assistant, all in one simulated wallet.
            </p>
            <div className="flex flex-wrap justify-center gap-4 pt-4">
              <Link to="/signup" className="rounded-full bg-[#003087] px-10 py-4 text-base font-bold text-white shadow-lg transition hover:scale-105 hover:bg-[#002B80]">Get Started</Link>
            </div>
          </div>

          {/* phone, cropped at the bottom edge of the hero */}
          <div className="relative mx-auto mt-14 flex h-[380px] max-w-3xl justify-center overflow-visible md:h-[460px]">
            <motion.div initial={reduce ? false : { y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.8 }} className="relative h-full overflow-hidden">
              <PhoneFrame size="lg"><WalletScreen /></PhoneFrame>
            </motion.div>
            <FloatCard reduce={reduce} delay={0} className="left-[6%] top-10 md:left-[10%]">
              <p className="text-xs text-slate-500">Received from Rahul</p><p className="font-bold text-emerald-600">₹500.00</p>
            </FloatCard>
            <FloatCard reduce={reduce} delay={1.3} className="right-[4%] top-28 md:right-[8%]">
              <p className="text-xs text-slate-500">Goa Trip</p><p className="font-bold text-purple-700">Split bill settled ✓</p>
            </FloatCard>
            <FloatCard reduce={reduce} delay={2.6} className="bottom-24 left-[2%] md:left-[6%]">
              <p className="text-xs text-slate-500">Budget alert</p><p className="font-bold text-amber-600">80% used</p>
            </FloatCard>
          </div>
        </div>
      </section>

      {/* 2. FEATURES */}
      <section id="features" className="scroll-mt-24 bg-slate-50 py-24">
        <div className="mx-auto max-w-7xl space-y-24 px-4 sm:px-6 lg:space-y-32 lg:px-8">
          <FeatureSection id="send" title="Send & receive money in seconds" icon={Zap} color="bg-blue-50"
            desc="Pay friends and merchants from your PaySync wallet. Every transfer uses an idempotency key and a double-entry ledger, so a retry never pays twice."
            mock={<PhoneFrame><SendScreen /></PhoneFrame>} />
          <FeatureSection id="wallet" title="Load your digital wallet effortlessly" icon={WalletIcon} color="bg-emerald-50" reverse
            desc="Keep virtual funds in your PaySync wallet. Top-ups via UPI, Card or Net Banking are simulated, so you can try everything with no real money."
            mock={<CardMockup />} />
          <FeatureSection id="expenses" title="Smart expense tracking & monthly budgets" icon={PieChart} color="bg-amber-50"
            desc="Expenses are auto-categorized. Set overall or category budgets and get alerts before you overspend."
            mock={<AnalyticsMockup />} />
          <FeatureSection id="split" title="Split bills & settle up seamlessly" icon={Users} color="bg-purple-50" reverse
            desc="Create groups, record shared expenses and let PaySync compute the fewest settlements needed to square everyone up."
            mock={<SplitMockup />} />
          <FeatureSection id="ai" title="Ask anything in English or Hinglish" icon={Bot} color="bg-orange-50"
            desc="Get answers from your own PaySync data through a rule-based finance assistant that understands English and Hinglish."
            mock={<AiChatMockup />} />
        </div>
      </section>

      {/* 3. DEEP BLUE */}
      <section className="bg-[#002B80] py-24 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-16 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="space-y-6">
            <h2 className="text-5xl font-extrabold tracking-tight">Send Fast. Spend Smart.</h2>
            <p className="text-xl text-blue-100">Modern money management built around simple flows and checks you can actually inspect in the code.</p>
            <div className="grid grid-cols-1 gap-4 pt-6 sm:grid-cols-3">
              {["JWT Auth", "Idempotent Payments", "Ledger Checks"].map((l) => (
                <div key={l} className="rounded-2xl border border-white/10 bg-white/10 p-4 text-sm font-bold">{l}</div>
              ))}
            </div>
          </div>
          <div className="relative flex items-center justify-center rounded-3xl border border-white/10 bg-white/5 px-8 py-10 lg:min-h-[440px] lg:py-0">
            <div className="lg:-my-14"><BigSendPhone /></div>
          </div>
        </div>
      </section>

      {/* 4. SECURITY */}
      <section id="security" className="scroll-mt-24 bg-white py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-4 text-center text-4xl font-extrabold text-slate-900">Built with safety checks.</h2>
          <p className="mx-auto mb-16 max-w-2xl text-center text-slate-600">What is actually implemented in this project. It is a demo, so no real money moves.</p>
          <div className="grid gap-8 md:grid-cols-3">
            <SecurityCard icon={Lock} tone="bg-blue-100 text-blue-700" title="Authenticated access"
              desc="JWT sessions, bcrypt-hashed passwords and role-based access (user, merchant, admin). The user always comes from the token, never from the request body." />
            <SecurityCard icon={ShieldCheck} tone="bg-emerald-100 text-emerald-700" title="Safe payments"
              desc="Idempotency keys stop duplicate payments, and wallet rows are locked in a fixed order so concurrent transfers cannot race." />
            <SecurityCard icon={Scale} tone="bg-violet-100 text-violet-700" title="Ledger checks"
              desc="Double-entry ledger with database CHECK constraints (no negative balance), and an audit that the system balance sums to zero." />
          </div>
        </div>
      </section>

      {/* 5. QR */}
      <section id="get-app" className="scroll-mt-24 bg-[#5CC8F5] py-24">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-12 px-4 sm:px-6 md:flex-row lg:px-8">
          <div className="space-y-4 text-[#003087]">
            <h2 className="text-4xl font-extrabold sm:text-5xl">Your Financial World. All in One App.</h2>
            <p className="text-xl font-medium">Scan to sign up on mobile.</p>
          </div>
          <div className="rounded-3xl bg-white p-6 shadow-xl"><QRCodeSVG value={`${window.location.origin}/signup`} size={200} /></div>
        </div>
      </section>
    </div>
  );
}

type FeatureProps = { id: string; title: string; desc: string; icon: ElementType; color: string; mock: ReactNode; reverse?: boolean };

function FeatureSection({ id, title, desc, icon: Icon, color, mock, reverse }: FeatureProps) {
  return (
    <Reveal>
      <div id={id} className="grid scroll-mt-28 items-center gap-12 lg:grid-cols-2">
        {/* panel stays centered; the phone is taller than the panel so it pokes out top and bottom */}
        <div className={`relative flex items-center justify-center rounded-[2rem] ${color} px-6 py-12 shadow-inner lg:min-h-[420px] lg:py-0 ${reverse ? "lg:order-2" : ""}`}>
          <div className="lg:-my-12">{mock}</div>
        </div>
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-white p-3 shadow-sm"><Icon className="h-6 w-6 text-[#0070E0]" /></div>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{title}</h2>
          </div>
          <p className="text-xl text-slate-600">{desc}</p>
          <Link to="/signup" className="inline-flex items-center gap-2 text-lg font-bold text-[#0070E0] hover:text-[#003087]">Try it <ArrowRight className="h-5 w-5" /></Link>
        </div>
      </div>
    </Reveal>
  );
}

function SecurityCard({ icon: Icon, title, desc, tone }: { icon: ElementType; title: string; desc: string; tone: string }) {
  return (
    <div className="rounded-3xl border border-slate-100 bg-white p-8 transition duration-300 hover:-translate-y-2 hover:border-[#0070E0] hover:shadow-2xl">
      <div className={`mb-6 flex h-16 w-16 items-center justify-center rounded-2xl ${tone}`}><Icon className="h-8 w-8" /></div>
      <h3 className="mb-3 text-2xl font-bold">{title}</h3>
      <p className="leading-relaxed text-slate-600">{desc}</p>
    </div>
  );
}
