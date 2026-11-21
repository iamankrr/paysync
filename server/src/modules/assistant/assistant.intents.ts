export type Intent =
  | "TOP_SPENDING"
  | "BUDGET_STATUS"
  | "SUBSCRIPTION_COST"
  | "WALLET_BALANCE"
  | "MONTH_SUMMARY"
  | "SAVINGS_TIPS"
  | "RECENT_TRANSACTIONS"
  | "UPCOMING_PAYMENTS"
  | "GROUP_BALANCES"
  | "COMPARE_MONTHS"
  | "HELP";

export type Period = "THIS_MONTH" | "LAST_MONTH";
export type Language = "hinglish" | "english";

export interface ParsedQuestion {
  intent: Intent;
  period: Period;
  amount: number | null;
  language: Language;
}

interface Rule {
  re: RegExp;
  weight: number;
}

// Order = tie-break priority: barabar score par pehle wala intent jeetta hai
const INTENT_RULES: { intent: Exclude<Intent, "HELP">; rules: Rule[] }[] = [
  {
    intent: "BUDGET_STATUS",
    rules: [
      { re: /\bbudgets?\b/, weight: 3 },
      { re: /\b(?:andar|within|under|over|exceed|exceeded|exceeding|bahar|limit|left|bacha|bachi|remaining)\b/, weight: 1 },
    ],
  },
  {
    intent: "SUBSCRIPTION_COST",
    rules: [
      { re: /\b(?:subscriptions?|recurring|netflix|spotify|ott|hotstar|amazon prime)\b/, weight: 3 },
      { re: /\b(?:kitna|kitne|how much|cost|total)\b/, weight: 1 },
    ],
  },
  {
    intent: "TOP_SPENDING",
    rules: [
      { re: /\bsabse (?:zyada|jyada|jada|jyaada)\b/, weight: 3 },
      { re: /\b(?:kahan|kaha|kidhar|kis cheez|kis category)\b.*\b(?:spend|spent|kharch|kharcha|paise|paisa)\b/, weight: 3 },
      { re: /\b(?:spend|spent|kharch|kharcha|paise|paisa)\b.*\b(?:kahan|kaha|kidhar)\b/, weight: 3 },
      { re: /\b(?:most|highest|biggest|largest|top)\b.*\b(?:spend|spent|spending|expense|expenses|categories|category)\b/, weight: 3 },
      { re: /\bwhere\b.*\b(?:spend|spent|money)\b/, weight: 3 },
      { re: /\b(?:category wise|categories|category)\b/, weight: 2 },
    ],
  },
  {
    intent: "COMPARE_MONTHS",
    rules: [
      {
        re: /\b(?:compare|comparison|versus|vs|difference|zyada ya kam)\b|\bthan last month\b|\b(?:pichle|pichhle) (?:month|mahine) se\b|\blast month se\b/,
        weight: 3,
      },
    ],
  },
  {
    intent: "SAVINGS_TIPS",
    rules: [
      {
        re: /\b(?:tips?|suggest|suggestions?|salah|advice|reduce)\b|\bsave more\b|\bhow (?:can|do|to|should) i save\b|\bkaise (?:save|bachat|bacha|bachau|bachaun)\b|\bbachat (?:badha|badhana|kaise)\b|\bkam kar(?:na|u|un|ne)?\b|\bcut (?:down|expenses|costs)\b/,
        weight: 3,
      },
    ],
  },
  {
    intent: "UPCOMING_PAYMENTS",
    rules: [
      {
        re: /\b(?:upcoming|due|overdue|reminders?|renew|renewal|renewals)\b|\bdue soon\b|\bnext payment\b|\bagl[ea] payment\b|\bkab (?:due|katega|kategi|kat)\b/,
        weight: 3,
      },
    ],
  },
  {
    intent: "WALLET_BALANCE",
    rules: [{ re: /\b(?:wallet|balance)\b|\bpaas kitne\b|\bkitne paise (?:hain|hai)\b/, weight: 3 }],
  },
  {
    intent: "RECENT_TRANSACTIONS",
    rules: [
      {
        re: /\b(?:transactions?|recent|history)\b|\blast (?:payments?|transfers?)\b|\bpichle (?:payments?|transfers?)\b|\bkisko (?:paise )?(?:bheje|bheja|diye)\b|\bkisne (?:paise )?bheje\b/,
        weight: 3,
      },
    ],
  },
  {
    intent: "GROUP_BALANCES",
    rules: [
      {
        re: /\b(?:groups?|owe|owes|udhaar|udhar|settle|settlements?|split|splits)\b|\bkisko (?:paise )?(?:dene|dena)\b|\bkisse (?:paise )?(?:lene|lena)\b/,
        weight: 3,
      },
    ],
  },
  {
    intent: "MONTH_SUMMARY",
    rules: [
      { re: /\b(?:summary|overview|report|income|kamai|kamaya|hisab|hisaab)\b|\bsavings? rate\b|\bhow am i doing\b/, weight: 3 },
      { re: /\b(?:total|kul)\b.*\b(?:kharcha|kharch|expense|expenses|spending|spend)\b/, weight: 3 },
      { re: /\bhow much\b.*\b(?:spend|spent)\b/, weight: 3 },
      { re: /\bkitna (?:kharcha|kharch|spend|kamaya|bachaya|bachat)\b/, weight: 2 },
      { re: /\b(?:savings?|bachat)\b/, weight: 2 },
    ],
  },
];

const MIN_SCORE = 2;

const HINGLISH_WORDS = new Set([
  "kya", "kahan", "kaha", "kitna", "kitne", "kitni", "hai", "hain", "hoon", "mera", "meri", "mere", "mein",
  "maine", "paise", "paisa", "kharcha", "kharch", "sabse", "zyada", "jyada", "mahine", "mahina", "raha", "rahi",
  "andar", "bahar", "batao", "bataiye", "dikhao", "kiye", "kiya", "hua", "hui", "pichle", "pichhle", "kisko",
  "kisse", "dene", "lene", "aur", "ka", "ke", "ki",
]);

const MULTIPLIERS: Record<string, number> = {
  k: 1_000,
  thousand: 1_000,
  hazar: 1_000,
  hazaar: 1_000,
  lakh: 100_000,
  lac: 100_000,
};

const NUM = "([0-9][0-9,]*(?:\\.[0-9]+)?)";
const MULT = "(k|thousand|hazar|hazaar|lakh|lac)";
const AMOUNT_PATTERNS: RegExp[] = [
  new RegExp(`(?:₹|\\brs\\b\\.?|\\binr\\b|\\brupees?\\b|\\brupaye\\b)\\s*${NUM}(?:\\s*${MULT}\\b)?`),
  new RegExp(`${NUM}\\s*(?:rs|inr|rupees?|rupaye)\\b`),
  new RegExp(`${NUM}\\s*${MULT}\\b`),
];

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

// "₹15,000", "rs 1,25,000", "20k", "2 lakh", "20 hazar", "15000 rupees"
export function extractAmount(question: string): number | null {
  const text = question.toLowerCase();
  for (const re of AMOUNT_PATTERNS) {
    const m = re.exec(text);
    if (!m) continue;
    const base = parseFloat(m[1].replace(/,/g, ""));
    const multiplier = m[2] ? MULTIPLIERS[m[2]] : 1;
    const value = base * multiplier;
    if (Number.isFinite(value) && value > 0) {
      return Math.round(value * 100) / 100;
    }
  }
  return null;
}

export function parseQuestion(question: string): ParsedQuestion {
  const text = normalize(question);

  let intent: Intent = "HELP";
  let best = 0;
  for (const { intent: candidate, rules } of INTENT_RULES) {
    let score = 0;
    for (const rule of rules) {
      if (rule.re.test(text)) score += rule.weight;
    }
    if (score > best) {
      best = score;
      intent = candidate;
    }
  }
  if (best < MIN_SCORE) intent = "HELP";

  const period: Period = /\b(?:pichle|pichhle|pichla|pichhla|previous|prev|last) (?:month|mahine|mahina)\b/.test(text)
    ? "LAST_MONTH"
    : "THIS_MONTH";

  const language: Language = text.split(" ").some((w) => HINGLISH_WORDS.has(w)) ? "hinglish" : "english";

  return { intent, period, amount: extractAmount(question), language };
}
