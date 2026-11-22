import {
  ArrowRight,
  ShieldCheck,
  Zap,
  Users,
  Bot,
  PieChart,
  Smartphone,
  CheckCircle2,
  Lock,
  QrCode,
  Send,
  ArrowDownToLine,
  Wallet as WalletIcon,
  CreditCard,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

export default function Home() {
  const [activeTab, setActiveTab] = useState<"personal" | "business">("personal");
  const [sendReqTab, setSendReqTab] = useState<"send" | "request">("send");

  return (
    <div className="w-full overflow-hidden">
      {/* 1. HERO SECTION - Sky Blue Background */}
      <section className="relative bg-[#5CC8F5] pt-12 pb-20 md:pt-16 md:pb-32 text-[#003087]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Pill Toggle */}
          <div className="flex justify-center mb-8">
            <div className="inline-flex rounded-full bg-white/40 p-1 backdrop-blur-md">
              <button
                onClick={() => setActiveTab("personal")}
                className={`rounded-full px-6 py-1.5 text-sm font-bold transition ${
                  activeTab === "personal" ? "bg-white text-[#003087] shadow-sm" : "text-[#003087]/80 hover:text-[#003087]"
                }`}
              >
                Personal
              </button>
              <button
                onClick={() => setActiveTab("business")}
                className={`rounded-full px-6 py-1.5 text-sm font-bold transition ${
                  activeTab === "business" ? "bg-white text-[#003087] shadow-sm" : "text-[#003087]/80 hover:text-[#003087]"
                }`}
              >
                Business
              </button>
            </div>
          </div>

          <div className="text-center max-w-4xl mx-auto space-y-6">
            <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight leading-none text-[#003087]">
              Send, Receive & Manage Money Smarter.
            </h1>
            <p className="text-lg sm:text-xl font-medium text-[#003087]/90 max-w-2xl mx-auto">
              Join millions using PaySync for instant transfers, split bills, smart budgeting, and AI-driven insights—all in one place.
            </p>
            <div className="flex flex-wrap justify-center gap-4 pt-4">
              <Link
                to="/signup"
                className="rounded-full bg-[#003087] px-8 py-3.5 text-base font-bold text-white shadow-lg transition hover:bg-[#002B80] hover:shadow-xl"
              >
                Get Started
              </Link>
              <Link
                to="/features"
                className="rounded-full bg-white px-8 py-3.5 text-base font-bold text-[#003087] shadow-sm transition hover:bg-slate-50"
              >
                Explore Features
              </Link>
            </div>
          </div>

          {/* Hero Product Showcase Mockup */}
          <div className="mt-12 md:mt-16 relative max-w-4xl mx-auto">
            <div className="rounded-3xl bg-white p-4 sm:p-8 shadow-2xl border border-white/50">
              <div className="rounded-2xl bg-slate-900 p-6 text-white space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-[#0070E0] flex items-center justify-center text-white font-bold">
                      PS
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-base">Demo Account</h3>
                      <p className="text-xs text-slate-400">demo@paysync.app</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-400">
                    Active Wallet
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="rounded-xl bg-slate-800/80 p-4 border border-slate-700">
                    <p className="text-xs text-slate-400">Total Balance</p>
                    <p className="text-2xl font-bold text-white mt-1">₹25,050.00</p>
                    <p className="text-xs text-emerald-400 mt-2">↑ +12% this month</p>
                  </div>
                  <div className="rounded-xl bg-slate-800/80 p-4 border border-slate-700">
                    <p className="text-xs text-slate-400">Monthly Income</p>
                    <p className="text-2xl font-bold text-emerald-400 mt-1">₹55,000.00</p>
                    <p className="text-xs text-slate-400 mt-2">Salary & Freelance</p>
                  </div>
                  <div className="rounded-xl bg-slate-800/80 p-4 border border-slate-700">
                    <p className="text-xs text-slate-400">Monthly Expenses</p>
                    <p className="text-2xl font-bold text-amber-400 mt-1">₹29,950.00</p>
                    <p className="text-xs text-slate-400 mt-2">Rent, Blinkit, Swiggy</p>
                  </div>
                </div>

                {/* Simulated Quick Action bar */}
                <div className="flex flex-wrap gap-3 pt-2">
                  <span className="rounded-xl bg-[#0070E0] px-4 py-2 text-xs font-bold text-white flex items-center gap-2">
                    <Send className="h-3.5 w-3.5" /> Send Money
                  </span>
                  <span className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-slate-200 flex items-center gap-2">
                    <ArrowDownToLine className="h-3.5 w-3.5" /> Request
                  </span>
                  <span className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-slate-200 flex items-center gap-2">
                    <Users className="h-3.5 w-3.5" /> Split Bill
                  </span>
                  <span className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-slate-200 flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-amber-400" /> AI Assistant
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FEATURE SHOWCASE SECTIONS - Alternating */}
      <section className="py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-24">

          {/* Feature 1: Send & Receive Money */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-1.5 text-xs font-bold text-[#0070E0]">
                <Zap className="h-3.5 w-3.5" /> Instant Transfers
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Send & receive money in seconds
              </h2>
              <p className="text-lg text-slate-600 leading-relaxed">
                Pay friends, family, or merchants instantly with zero hassle. Multi-layered protection ensures every transaction reaches the right wallet smoothly.
              </p>
              <ul className="space-y-3 text-slate-700 font-medium">
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" /> Instant peer-to-peer transfers with phone or email
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" /> Idempotent ledger protection for double-spend prevention
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" /> Real-time status updates and downloadable receipts
                </li>
              </ul>
              <div>
                <Link to="/signup" className="inline-flex items-center gap-2 font-bold text-[#0070E0] hover:text-[#003087]">
                  Start sending now <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
            <div className="rounded-3xl bg-slate-50 p-6 sm:p-8 border border-slate-200/80 shadow-lg">
              <div className="rounded-2xl bg-white p-6 shadow-md space-y-4">
                <div className="flex items-center justify-between border-b pb-3">
                  <span className="font-bold text-slate-800">Send Money</span>
                  <span className="text-xs text-[#0070E0] font-semibold">Step 2 of 2</span>
                </div>
                <div className="space-y-3">
                  <div className="rounded-lg bg-slate-50 p-3 flex justify-between items-center">
                    <span className="text-xs text-slate-500">Recipient</span>
                    <span className="text-sm font-semibold text-slate-900">rahul.demo@paysync.app</span>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 flex justify-between items-center">
                    <span className="text-xs text-slate-500">Amount</span>
                    <span className="text-lg font-bold text-[#003087]">₹1,200.00</span>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <span className="text-xs text-slate-500">Note</span>
                    <p className="text-xs font-medium text-slate-800 mt-1">Movie tickets & snacks</p>
                  </div>
                  <button className="w-full rounded-xl bg-[#0070E0] py-3 text-sm font-bold text-white">
                    Confirm Transfer
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Feature 2: Digital Wallet */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center lg:flex-row-reverse">
            <div className="lg:order-2 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-1.5 text-xs font-bold text-[#0070E0]">
                <WalletIcon className="h-3.5 w-3.5" /> Digital Wallet
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Load your digital wallet effortlessly
              </h2>
              <p className="text-lg text-slate-600 leading-relaxed">
                Store virtual funds securely in your PaySync wallet. Quick top-ups via UPI, Card, or Net Banking mean you are always ready for any payment.
              </p>
              <ul className="space-y-3 text-slate-700 font-medium">
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" /> One-click simulated top-ups
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" /> Comprehensive ledger logs & immutable audits
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" /> Overdraft protection with zero hidden charges
                </li>
              </ul>
              <div>
                <Link to="/signup" className="inline-flex items-center gap-2 font-bold text-[#0070E0] hover:text-[#003087]">
                  Create your wallet <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
            <div className="lg:order-1 rounded-3xl bg-slate-50 p-6 sm:p-8 border border-slate-200/80 shadow-lg">
              <div className="rounded-2xl bg-gradient-to-br from-[#003087] to-[#0070E0] p-6 text-white space-y-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs text-blue-200">PaySync Virtual Card</p>
                    <p className="text-xl font-bold mt-1">•••• •••• •••• 9810</p>
                  </div>
                  <CreditCard className="h-8 w-8 text-blue-200" />
                </div>
                <div className="pt-4 flex justify-between items-end">
                  <div>
                    <p className="text-xs text-blue-200">Card Holder</p>
                    <p className="text-sm font-semibold">DEMO USER</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-blue-200">Expires</p>
                    <p className="text-sm font-semibold">12/28</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Feature 3: Smart Expense Management */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-1.5 text-xs font-bold text-[#0070E0]">
                <PieChart className="h-3.5 w-3.5" /> Expense Analytics
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Smart expense tracking & monthly budgets
              </h2>
              <p className="text-lg text-slate-600 leading-relaxed">
                Categorize expenses automatically. Set overall or category-level monthly budgets and receive alerts before you overspend.
              </p>
              <ul className="space-y-3 text-slate-700 font-medium">
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" /> Auto-categorization (Zomato → Food, Blinkit → Groceries)
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" /> Visual breakdown charts & monthly comparisons
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" /> Budget alerts (Warning at 80%, Exceeded at 100%)
                </li>
              </ul>
              <div>
                <Link to="/signup" className="inline-flex items-center gap-2 font-bold text-[#0070E0] hover:text-[#003087]">
                  View budget tools <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
            <div className="rounded-3xl bg-slate-50 p-6 sm:p-8 border border-slate-200/80 shadow-lg space-y-4">
              <div className="rounded-2xl bg-white p-4 border border-slate-200 flex justify-between items-center">
                <div>
                  <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded">SHOPPING</span>
                  <p className="font-bold text-slate-900 mt-1">Amazon Shoes & Flipkart</p>
                </div>
                <span className="font-bold text-red-600">₹2,499.00</span>
              </div>
              <div className="rounded-2xl bg-white p-4 border border-slate-200 flex justify-between items-center">
                <div>
                  <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">FOOD</span>
                  <p className="font-bold text-slate-900 mt-1">Zomato Lunch</p>
                </div>
                <span className="font-bold text-slate-900">₹380.00</span>
              </div>
            </div>
          </div>

          {/* Feature 4: Split Bills with Friends */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center lg:flex-row-reverse">
            <div className="lg:order-2 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-1.5 text-xs font-bold text-[#0070E0]">
                <Users className="h-3.5 w-3.5" /> Group Splits
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Split bills & settle up seamlessly
              </h2>
              <p className="text-lg text-slate-600 leading-relaxed">
                Planning a trip or dinner with friends? Create groups, record shared expenses (Equal/Exact/Percentage), and let PaySync compute simplified minimum settlements.
              </p>
              <ul className="space-y-3 text-slate-700 font-medium">
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" /> Optimal debt minimization algorithm
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" /> One-click "Mark as Paid" settlement sync
                </li>
              </ul>
              <div>
                <Link to="/signup" className="inline-flex items-center gap-2 font-bold text-[#0070E0] hover:text-[#003087]">
                  Start a group <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
            <div className="lg:order-1 rounded-3xl bg-slate-50 p-6 sm:p-8 border border-slate-200/80 shadow-lg">
              <div className="rounded-2xl bg-white p-5 space-y-3 border border-slate-200">
                <div className="flex justify-between items-center border-b pb-3">
                  <span className="font-bold text-slate-900">Goa Trip Group</span>
                  <span className="text-xs bg-emerald-100 text-emerald-700 font-bold px-2 py-0.5 rounded">3 Members</span>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-slate-700">
                    <span>Hotel Booking</span>
                    <span className="font-bold">₹9,000.00</span>
                  </div>
                  <div className="flex justify-between text-slate-700">
                    <span>Scooter Rental</span>
                    <span className="font-bold">₹1,500.00</span>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t bg-slate-50 p-3 rounded-xl">
                  <p className="text-xs font-bold text-[#0070E0]">Suggested Settlement</p>
                  <p className="text-xs font-semibold text-slate-800 mt-1">Priya Verma pays Demo User ₹2,900.00</p>
                </div>
              </div>
            </div>
          </div>

          {/* Feature 5: AI Finance Assistant */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-4 py-1.5 text-xs font-bold text-amber-700">
                <Bot className="h-3.5 w-3.5 text-amber-500" /> AI Finance Assistant
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Ask anything about your money in English or Hinglish
              </h2>
              <p className="text-lg text-slate-600 leading-relaxed">
                "Maine is month sabse zyada paise kahan spend kiye?" Get instant rule-based & AI-driven answers directly from your live PaySync data.
              </p>
              <ul className="space-y-3 text-slate-700 font-medium">
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" /> Natural language queries with zero setup
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" /> Privacy-first: strictly queries your authorized data
                </li>
              </ul>
              <div>
                <Link to="/signup" className="inline-flex items-center gap-2 font-bold text-[#0070E0] hover:text-[#003087]">
                  Try AI Assistant <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
            <div className="rounded-3xl bg-slate-900 p-6 sm:p-8 text-white shadow-xl">
              <div className="space-y-4 text-sm">
                <div className="bg-slate-800 p-3 rounded-2xl max-w-[85%] self-end ml-auto text-emerald-400 font-medium">
                  Maine is month sabse zyada paise kahan spend kiye?
                </div>
                <div className="bg-slate-800/80 p-3 rounded-2xl max-w-[85%] text-slate-200 border border-slate-700">
                  Is month aapne kul ₹29,950 kharch kiye. Sabse zyada kharcha <span className="font-bold text-white">House Rent</span> par hua (₹12,000 / 40%).
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 3. LARGE PROMOTIONAL BANNER */}
      <section className="bg-[#002B80] py-20 text-white text-center relative overflow-hidden">
        <div className="mx-auto max-w-5xl px-4 relative z-10 space-y-6">
          <h2 className="text-4xl sm:text-6xl font-extrabold tracking-tight">
            Send Fast. Spend Smart. Stay in Control.
          </h2>
          <p className="text-lg sm:text-xl text-blue-100 max-w-2xl mx-auto">
            Experience modern financial management designed for simplicity, security, and intelligence.
          </p>
          <div className="pt-4">
            <Link
              to="/signup"
              className="rounded-full bg-white px-8 py-3.5 text-base font-bold text-[#003087] shadow-lg transition hover:bg-slate-100"
            >
              Open Your PaySync Account
            </Link>
          </div>
        </div>
      </section>

      {/* 4. SEND & REQUEST MONEY SECTION - Deep Navy */}
      <section className="bg-[#003087] py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center space-y-12">
          <div className="max-w-3xl mx-auto space-y-4">
            <h2 className="text-3xl sm:text-5xl font-extrabold">
              Send & request payments quickly & securely
            </h2>
            <p className="text-blue-100 text-lg">
              Search by name, email, or phone number to transfer or request money in seconds.
            </p>
          </div>

          <div className="max-w-md mx-auto rounded-3xl bg-white text-slate-900 p-6 shadow-2xl space-y-4 text-left">
            <div className="flex border-b">
              <button
                onClick={() => setSendReqTab("send")}
                className={`flex-1 py-3 text-center font-bold text-sm border-b-2 ${
                  sendReqTab === "send" ? "border-[#0070E0] text-[#0070E0]" : "border-transparent text-slate-400"
                }`}
              >
                Send Money
              </button>
              <button
                onClick={() => setSendReqTab("request")}
                className={`flex-1 py-3 text-center font-bold text-sm border-b-2 ${
                  sendReqTab === "request" ? "border-[#0070E0] text-[#0070E0]" : "border-transparent text-slate-400"
                }`}
              >
                Request Money
              </button>
            </div>
            <div className="space-y-3 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                  {sendReqTab === "send" ? "Send to" : "Request from"}
                </label>
                <input
                  type="text"
                  readOnly
                  value="priya.demo@paysync.app"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Amount</label>
                <input
                  type="text"
                  readOnly
                  value="₹800.00"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-base font-bold text-[#003087]"
                />
              </div>
              <button className="w-full rounded-xl bg-[#0070E0] py-3 text-sm font-bold text-white shadow-md">
                {sendReqTab === "send" ? "Send ₹800.00 Now" : "Request ₹800.00"}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. SECURITY SECTION */}
      <section className="py-20 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-1.5 text-xs font-bold text-emerald-700">
              <ShieldCheck className="h-4 w-4 text-emerald-600" /> Always Protected
            </div>
            <h2 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
              Your Money. Your Control. Your Security.
            </h2>
            <p className="text-lg text-slate-600">
              We employ bank-grade security protocols, JWT token authentication, and database constraints to safeguard every unit of currency.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="rounded-3xl bg-white p-8 border border-slate-200/80 shadow-sm space-y-4">
              <div className="h-12 w-12 rounded-2xl bg-blue-50 flex items-center justify-center text-[#0070E0]">
                <Lock className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Encrypted Transactions</h3>
              <p className="text-slate-600 text-sm leading-relaxed">
                All data transmission uses 256-bit encryption. Your financial information is never exposed to third parties.
              </p>
            </div>
            <div className="rounded-3xl bg-white p-8 border border-slate-200/80 shadow-sm space-y-4">
              <div className="h-12 w-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Ledger Invariant Audit</h3>
              <p className="text-slate-600 text-sm leading-relaxed">
                System ledger checks ensure total system balance equals zero, guaranteeing absolute transactional integrity.
              </p>
            </div>
            <div className="rounded-3xl bg-white p-8 border border-slate-200/80 shadow-sm space-y-4">
              <div className="h-12 w-12 rounded-2xl bg-purple-50 flex items-center justify-center text-purple-600">
                <Zap className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Fraud Prevention</h3>
              <p className="text-slate-600 text-sm leading-relaxed">
                Idempotency keys prevent duplicate payments while row-locking safeguards against concurrent race conditions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. MOBILE APP PROMOTION - Bright Sky Blue */}
      <section className="bg-[#5CC8F5] py-20 text-[#003087]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center space-y-8">
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
            Your Financial World. All in One App.
          </h2>
          <p className="text-lg text-[#003087]/90 max-w-xl mx-auto font-medium">
            Daily and securely spend, send, and manage your transactions—all in one place. Scan to sign up on mobile.
          </p>
          <div className="inline-block rounded-3xl bg-white p-6 shadow-xl">
            <div className="h-40 w-40 bg-slate-100 rounded-2xl flex flex-col items-center justify-center gap-2 border border-slate-200 mx-auto">
              <QrCode className="h-20 w-20 text-[#003087]" />
              <span className="text-[10px] font-bold text-slate-500 uppercase">Scan to Open App</span>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FINAL CTA SECTION */}
      <section className="py-20 bg-white text-center">
        <div className="mx-auto max-w-4xl px-4 space-y-6">
          <h2 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
            Ready to take control of your finances?
          </h2>
          <p className="text-lg text-slate-600 max-w-xl mx-auto">
            Create your account in under two minutes and discover a smarter way to manage payments.
          </p>
          <div className="flex flex-wrap justify-center gap-4 pt-4">
            <Link
              to="/signup"
              className="rounded-full bg-[#003087] px-8 py-3.5 text-base font-bold text-white shadow-lg transition hover:bg-[#002B80]"
            >
              Get Started Now
            </Link>
            <Link
              to="/login"
              className="rounded-full border-2 border-[#003087] px-8 py-3.5 text-base font-bold text-[#003087] transition hover:bg-slate-50"
            >
              Log In to Account
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
