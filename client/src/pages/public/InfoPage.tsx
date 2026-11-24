import { Link, useParams } from "react-router-dom";

const PAGES: Record<string, { title: string; body: string[] }> = {
  "how-it-works": { title: "How PaySync works", body: [
    "Sign up, and you get a simulated wallet. Add money through the demo top-up, then send it to other PaySync users.",
    "Every transfer is recorded in a double-entry ledger, and the system wallet always nets to zero.",
    "Expenses, budgets, subscriptions, group splits and the assistant all read from the same data." ] },
  faq: { title: "FAQ", body: [
    "Is this real money? No. PaySync is a portfolio project and every payment is simulated.",
    "Does it connect to a bank or UPI? No. UPI, Card and Net Banking top-ups are demo flows only.",
    "How does the assistant work? It is rule-based: it parses English and Hinglish questions and answers from your own data." ] },
  about: { title: "About this project", body: [
    "PaySync is a full-stack portfolio project: React, TypeScript, Express, PostgreSQL and Prisma.",
    "It demonstrates ledger design, idempotent payments, role-based access, split-bill math and analytics." ] },
  terms: { title: "Terms", body: [
    "This is a demo application with no real financial service behind it.",
    "Do not enter real card, bank or identity details anywhere in the app." ] },
  privacy: { title: "Privacy", body: [
    "Demo accounts only. Passwords are stored as bcrypt hashes.",
    "Please use throwaway details when signing up." ] },
  disclaimer: { title: "Simulation disclaimer", body: [
    "All payments, balances and top-ups in PaySync are simulated.",
    "PaySync is not a bank, a payment institution or a UPI app, and risk indicators are educational flags, not fraud detection." ] },
};

export default function InfoPage() {
  const { slug = "" } = useParams();
  const page = PAGES[slug];
  return (
    <section className="mx-auto min-h-[60vh] max-w-3xl px-4 py-20 sm:px-6">
      <h1 className="mb-8 text-4xl font-extrabold tracking-tight text-[#003087]">{page ? page.title : "Page not found"}</h1>
      <div className="space-y-5 text-lg text-slate-600">
        {(page ? page.body : ["This page does not exist."]).map((p) => <p key={p}>{p}</p>)}
      </div>
      <Link to="/" className="mt-10 inline-block font-bold text-[#0070E0] hover:text-[#003087]">← Back to home</Link>
    </section>
  );
}
