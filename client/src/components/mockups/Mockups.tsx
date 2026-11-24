import { ArrowDownToLine, ArrowUpRight, Users, Send, Wallet, Bot, Landmark, CreditCard, Smartphone } from "lucide-react";
import PhoneFrame from "./PhoneFrame";

const Avatar = ({ name, tone }: { name: string; tone: string }) => (
  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ${tone}`}>{name[0]}</div>
);

/* ---------- screens (rendered inside PhoneFrame) ---------- */

export function WalletScreen() {
  const tx = [
    { n: "Rahul", d: "Received", a: "+₹500.00", pos: true, tone: "bg-emerald-500" },
    { n: "Swiggy", d: "Food", a: "−₹349.00", pos: false, tone: "bg-orange-500" },
    { n: "Priya", d: "Sent", a: "−₹1,200.00", pos: false, tone: "bg-violet-500" },
  ];
  return (
    <div className="flex h-full flex-col px-4 pb-4 pt-9 text-[12px]">
      <p className="text-[11px] text-slate-500">Good morning,</p>
      <p className="text-base font-bold">Demo User</p>
      <div className="mt-3 rounded-2xl bg-gradient-to-br from-[#003087] to-[#0070E0] p-4 text-white">
        <p className="text-[10px] uppercase tracking-wider text-blue-100">Wallet balance</p>
        <p className="mt-1 text-2xl font-extrabold">₹25,050.00</p>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {[{ i: Send, l: "Send" }, { i: ArrowDownToLine, l: "Request" }, { i: Users, l: "Split" }].map(({ i: I, l }) => (
          <div key={l} className="flex flex-col items-center gap-1 rounded-xl bg-white py-2 shadow-sm">
            <I className="h-4 w-4 text-[#0070E0]" />
            <span className="text-[10px] font-semibold">{l}</span>
          </div>
        ))}
      </div>
      <p className="mb-2 mt-4 text-[11px] font-bold uppercase tracking-wide text-slate-500">Recent</p>
      <div className="space-y-2">
        {tx.map((t) => (
          <div key={t.n} className="flex items-center gap-2 rounded-xl bg-white p-2 shadow-sm">
            <Avatar name={t.n} tone={t.tone} />
            <div className="min-w-0 flex-1"><p className="font-semibold leading-tight">{t.n}</p><p className="text-[10px] text-slate-500">{t.d}</p></div>
            <span className={`font-bold ${t.pos ? "text-emerald-600" : "text-slate-800"}`}>{t.a}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SendScreen() {
  return (
    <div className="flex h-full flex-col px-4 pb-5 pt-9 text-[12px]">
      <p className="text-base font-bold">Send money</p>
      <p className="mt-4 text-[10px] font-semibold uppercase tracking-wide text-slate-500">To</p>
      <div className="mt-1 flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm">
        <Avatar name="Rahul" tone="bg-emerald-500" />
        <div><p className="font-semibold leading-tight">Rahul Sharma</p><p className="text-[10px] text-slate-500">rahul.demo@paysync.app</p></div>
      </div>
      <div className="mt-5 text-center">
        <p className="text-[10px] uppercase tracking-wide text-slate-500">Amount</p>
        <p className="text-4xl font-extrabold text-[#003087]">₹1,200</p>
        <p className="mt-1 text-[10px] text-slate-500">Balance after: ₹23,850.00</p>
      </div>
      <p className="mt-5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Note</p>
      <div className="mt-1 rounded-xl bg-white p-3 shadow-sm text-slate-700">Dinner split 🍕</div>
      <div className="mt-auto rounded-full bg-[#003087] py-3 text-center text-sm font-bold text-white">Confirm Transfer</div>
    </div>
  );
}

/* ---------- standalone panels (no phone) ---------- */

export function CardMockup() {
  return (
    <div className="w-full max-w-[340px] space-y-4">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#003087] via-[#0070E0] to-[#5CC8F5] p-6 text-white shadow-2xl">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
        <div className="absolute -bottom-14 -left-8 h-40 w-40 rounded-full bg-white/10" />
        <div className="relative flex items-center justify-between"><span className="text-sm font-bold tracking-wide">PaySync</span><Wallet className="h-5 w-5" /></div>
        <p className="relative mt-10 text-xl font-semibold tracking-[0.25em]">•••• •••• •••• 9810</p>
        <div className="relative mt-6 flex items-end justify-between text-xs">
          <div><p className="text-[10px] uppercase text-blue-100">Card holder</p><p className="font-semibold">Demo User</p></div>
          <div><p className="text-[10px] uppercase text-blue-100">Expires</p><p className="font-semibold">12/28</p></div>
        </div>
      </div>
      <div className="rounded-2xl bg-white p-4 shadow-lg">
        <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">Add money (simulated)</p>
        <div className="grid grid-cols-3 gap-2">
          {[{ i: Smartphone, l: "UPI" }, { i: CreditCard, l: "Card" }, { i: Landmark, l: "Net Banking" }].map(({ i: I, l }) => (
            <div key={l} className="flex flex-col items-center gap-1 rounded-xl bg-emerald-50 py-3 text-[11px] font-semibold text-emerald-800">
              <I className="h-4 w-4" />{l}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AnalyticsMockup() {
  const r = 42, c = 2 * Math.PI * r;
  const segs = [{ p: 0.45, col: "#f97316" }, { p: 0.3, col: "#8b5cf6" }, { p: 0.25, col: "#0ea5e9" }];
  let off = 0;
  const bars = [
    { l: "Food", v: "₹6,200 / ₹8,000", w: 78, col: "bg-orange-500" },
    { l: "Shopping", v: "₹4,100 / ₹5,000", w: 82, col: "bg-violet-500" },
    { l: "Rent", v: "₹12,000 / ₹12,000", w: 100, col: "bg-sky-500" },
  ];
  return (
    <div className="w-full max-w-[360px] rounded-3xl bg-white p-5 shadow-2xl">
      <div className="flex items-center justify-between"><p className="font-bold">This month</p><span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">Budget 80% used</span></div>
      <div className="my-4 flex items-center gap-5">
        <svg viewBox="0 0 100 100" className="h-28 w-28 -rotate-90 shrink-0">
          <circle cx="50" cy="50" r={r} fill="none" stroke="#f1f5f9" strokeWidth="14" />
          {segs.map((s, i) => { const el = (
            <circle key={i} cx="50" cy="50" r={r} fill="none" stroke={s.col} strokeWidth="14" strokeDasharray={`${s.p * c - 2} ${c}`} strokeDashoffset={-off * c} />); off += s.p; return el; })}
        </svg>
        <div><p className="text-[11px] text-slate-500">Total spent</p><p className="text-2xl font-extrabold">₹22,300</p></div>
      </div>
      <div className="space-y-3">
        {bars.map((b) => (
          <div key={b.l}>
            <div className="mb-1 flex justify-between text-[11px]"><span className="font-semibold">{b.l}</span><span className="text-slate-500">{b.v}</span></div>
            <div className="h-2 rounded-full bg-slate-100"><div className={`h-2 rounded-full ${b.col}`} style={{ width: `${b.w}%` }} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SplitMockup() {
  const ex = [{ t: "Hotel (2 nights)", p: "Rahul paid", a: "₹9,000" }, { t: "Scooter rental", p: "You paid", a: "₹1,800" }, { t: "Beach dinner", p: "Priya paid", a: "₹2,400" }];
  return (
    <div className="w-full max-w-[360px] rounded-3xl bg-white p-5 shadow-2xl">
      <div className="flex items-center justify-between">
        <div><p className="text-lg font-bold">Goa Trip 🌴</p><p className="text-[11px] text-slate-500">3 members · ₹13,200 total</p></div>
        <div className="flex -space-x-2">
          {[["Y", "bg-sky-500"], ["R", "bg-emerald-500"], ["P", "bg-violet-500"]].map(([n, t]) => <div key={n} className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-[11px] font-bold text-white ${t}`}>{n}</div>)}
        </div>
      </div>
      <div className="mt-4 space-y-2">
        {ex.map((e) => (
          <div key={e.t} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
            <div><p className="font-semibold">{e.t}</p><p className="text-[10px] text-slate-500">{e.p}</p></div><span className="font-bold">{e.a}</span>
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-2xl bg-purple-50 p-3">
        <p className="text-[10px] font-bold uppercase tracking-wide text-purple-700">Suggested settlement</p>
        <div className="mt-2 flex items-center justify-between text-xs"><span className="font-semibold">Priya <ArrowUpRight className="inline h-3 w-3" /> Rahul</span><span className="font-extrabold text-purple-800">₹1,500</span></div>
        <div className="mt-3 rounded-full bg-purple-600 py-2 text-center text-xs font-bold text-white">Settle up</div>
      </div>
    </div>
  );
}

export function AiChatMockup() {
  return (
    <div className="w-full max-w-[360px] space-y-3 rounded-3xl bg-white p-5 shadow-2xl text-[13px]">
      <div className="flex items-center gap-2 border-b border-slate-100 pb-3"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-100"><Bot className="h-4 w-4 text-orange-600" /></div><p className="font-bold">PaySync Assistant</p></div>
      <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-[#003087] px-3 py-2 text-white">Is mahine kitna kharcha hua?</div>
      <div className="w-fit max-w-[90%] rounded-2xl rounded-bl-sm bg-slate-100 px-3 py-2 text-slate-800">Is mahine aapne <b>₹22,300</b> kharch kiye. Sabse zyada <b>Rent</b> (₹12,000) aur <b>Food</b> (₹6,200) pe.</div>
      <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-[#003087] px-3 py-2 text-white">Food budget kitna bacha hai?</div>
      <div className="w-fit max-w-[90%] rounded-2xl rounded-bl-sm bg-slate-100 px-3 py-2 text-slate-800">Food budget ₹8,000 hai, <b>₹1,800</b> bacha hai (78% use ho chuka).</div>
    </div>
  );
}

/** Deep-blue section: large phone with the send-money confirmation. */
export function BigSendPhone() {
  return (<PhoneFrame size="lg"><SendScreen /></PhoneFrame>);
}
