import { Bot, Send, User } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { askAssistantRequest } from "../../api/assistant";
import { getErrorMessage } from "../../api/client";
import { useAuth } from "../../hooks/useAuth";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  sources?: string[];
  isError?: boolean;
}

const SUGGESTIONS = [
  "Maine is month sabse zyada paise kahan spend kiye?",
  "Mera monthly budget ₹15,000 hai. Kya main budget ke andar hoon?",
  "Mere monthly subscriptions par kitna kharcha ho raha hai?",
  "Compare this month with last month",
  "Give me tips to save more",
  "What is my wallet balance?",
];

export default function AiAssistant() {
  const { user } = useAuth();
  const firstName = user?.name.split(" ")[0] ?? "there";

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome",
      role: "assistant",
      text: `Hi ${firstName}! Ask me about your own PaySync data in English or Hinglish. I look at your wallet, expenses, budgets, subscriptions and groups. Try one of the questions below.`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [engine, setEngine] = useState<"rules" | "gemini">("rules");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  async function send(raw: string) {
    const question = raw.trim();
    if (question.length < 2 || loading) return;

    const generateId = () => (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : Math.random().toString(36).substring(2));

    setMessages((m) => [...m, { id: generateId(), role: "user", text: question }]);
    setInput("");
    setLoading(true);
    try {
      const reply = await askAssistantRequest(question);
      setEngine(reply.generatedBy === "gemini" ? "gemini" : "rules");
      setMessages((m) => [
        ...m,
        { id: generateId(), role: "assistant", text: reply.answer, sources: reply.sources },
      ]);
    } catch (err) {
      setMessages((m) => [
        ...m,
        { id: generateId(), role: "assistant", text: getErrorMessage(err), isError: true },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void send(input);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">AI Finance Assistant</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Answers come only from your own data. When AI mode is on, a short summary of your data is sent to Google Gemini to write the reply. This is not financial advice.
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          {engine === "gemini" ? "AI assistant (Gemini)" : "Rule-based assistant"}
        </span>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="h-[55vh] space-y-4 overflow-y-auto p-4" aria-live="polite">
          {messages.map((m) => (
            <div key={m.id} className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  m.role === "user"
                    ? "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                    : "bg-brand-600 text-white"
                }`}
              >
                {m.role === "user" ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
              </div>
              <div
                className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm ${
                  m.role === "user"
                    ? "bg-brand-600 text-white"
                    : m.isError
                      ? "border border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300"
                      : "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100"
                }`}
              >
                {m.text}
                {m.sources && m.sources.length > 0 && (
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    Based on your: {m.sources.join(", ")}
                  </p>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
                <Bot className="h-4 w-4" />
              </div>
              <div className="rounded-2xl bg-slate-100 px-4 py-2.5 text-sm text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                Looking at your data...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="border-t border-slate-100 p-4 dark:border-slate-800">
          <div className="mb-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => void send(s)}
                disabled={loading}
                className="rounded-full border border-slate-200 px-3 py-1.5 text-left text-xs font-medium text-slate-600 transition hover:border-brand-500 hover:bg-brand-500/10 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300"
              >
                {s}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={300}
              placeholder="Ask about your spending, budget, wallet..."
              aria-label="Your question"
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500"
            />
            <button
              type="submit"
              disabled={loading || input.trim().length < 2}
              className="flex items-center gap-2 rounded-full bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              Ask
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
