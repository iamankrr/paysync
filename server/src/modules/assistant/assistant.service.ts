import { Prisma } from "@prisma/client";
import { currentIstMonth } from "../../utils/istDate";
import { addMonths } from "../../utils/months";
import { categoryLabel, formatInr } from "../../utils/money";
import { getInsights } from "../analytics/analytics.service";
import { classify } from "../budgets/budget.rules";
import { getBudgetStatus } from "../budgets/budget.service";
import { getSummary } from "../expenses/expense.service";
import { getGroupDetail, listGroups } from "../groups/group.service";
import { listSubscriptions } from "../subscriptions/subscription.service";
import { listTransactions } from "../wallet/history.service";
import { getWalletByUserId } from "../wallet/wallet.service";
import { parseQuestion, type Intent, type Period } from "./assistant.intents";
import { allowLlm, askGemini, geminiEnabled } from "./assistant.llm";

export interface AssistantReply {
  answer: string;
  intent: Intent;
  period: Period;
  sources: string[];
  generatedBy: "rules" | "gemini";
}

type Say = (english: string, hinglish: string) => string;

const SOURCES: Record<Intent, string[]> = {
  TOP_SPENDING: ["Expenses"],
  BUDGET_STATUS: ["Expenses", "Budgets"],
  SUBSCRIPTION_COST: ["Subscriptions"],
  WALLET_BALANCE: ["Wallet"],
  MONTH_SUMMARY: ["Expenses", "Insights"],
  SAVINGS_TIPS: ["Expenses", "Subscriptions", "Budgets"],
  RECENT_TRANSACTIONS: ["Wallet"],
  UPCOMING_PAYMENTS: ["Subscriptions"],
  GROUP_BALANCES: ["Groups"],
  COMPARE_MONTHS: ["Expenses"],
  HELP: [],
};

const money = (n: number): string => formatInr(n);
const round1 = (n: number): number => Math.round(n * 10) / 10;

function monthLabel(ym: string): string {
  return new Date(`${ym}-01T00:00:00Z`).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function ymdLabel(ymd: string): string {
  return new Date(`${ymd}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function dayLabel(date: Date): string {
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
}

async function topSpending(userId: string, ym: string, say: Say): Promise<string> {
  const s = await getSummary(userId, ym);
  const label = monthLabel(ym);
  const total = s.expense.toNumber();

  if (total === 0 || s.expenseByCategory.length === 0) {
    return say(`You have no expenses recorded for ${label}.`, `${label} mein aapka koi kharcha record nahi hai.`);
  }

  const top = s.expenseByCategory.slice(0, 3);
  const best = categoryLabel(top[0].category);
  const head = say(
    `In ${label} you spent ${money(total)} in total. Your highest spending was on ${best}.`,
    `${label} mein aapne kul ${money(total)} kharch kiye. Sabse zyada kharcha ${best} par hua.`,
  );
  const lines = top.map(
    (c, i) => `${i + 1}. ${categoryLabel(c.category)}: ${money(c.total.toNumber())} (${c.percent}%)`,
  );
  return [head, ...lines].join("\n");
}

async function budgetStatus(userId: string, ym: string, amount: number | null, say: Say): Promise<string> {
  const label = monthLabel(ym);
  const [summary, budgets] = await Promise.all([getSummary(userId, ym), getBudgetStatus(userId, ym)]);
  const spent = summary.expense;
  const top = summary.expenseByCategory[0];
  const lines: string[] = [];

  let limit: Prisma.Decimal | null = null;
  let mentioned = false;
  if (amount !== null && amount >= 1 && amount <= 10_000_000) {
    limit = new Prisma.Decimal(amount.toFixed(2));
    mentioned = true;
  } else {
    const overall = budgets.budgets.find((b) => b.category === "ALL");
    if (overall) limit = overall.limit;
  }

  if (!limit) {
    lines.push(
      say(
        `You have not set an overall monthly budget yet. Tell me your budget (for example "my budget is ₹15,000") or set one in Budget Manager.`,
        `Aapne abhi tak overall monthly budget set nahi kiya hai. Apna budget bata dijiye (jaise "mera budget ₹15,000 hai") ya Budget Manager mein set kijiye.`,
      ),
    );
  } else {
    const { percent, status } = classify(spent, limit);
    const limitText = money(limit.toNumber());
    const spentText = money(spent.toNumber());

    lines.push(
      mentioned
        ? say(
            `Using the budget you mentioned (${limitText}), you have spent ${spentText} in ${label} (${percent}%).`,
            `Aapne jo budget bataya (${limitText}), uske hisaab se ${label} mein ${spentText} kharch hue hain (${percent}%).`,
          )
        : say(
            `Your ${label} budget is ${limitText} and you have spent ${spentText} (${percent}%).`,
            `${label} ka aapka budget ${limitText} hai aur ${spentText} kharch hue hain (${percent}%).`,
          ),
    );

    if (status === "EXCEEDED") {
      const over = money(spent.sub(limit).toNumber());
      lines.push(say(`You are over budget by ${over}.`, `Aap budget se ${over} upar chale gaye hain.`));
    } else if (status === "WARNING") {
      const left = money(limit.sub(spent).toNumber());
      lines.push(
        say(
          `You are still within budget, but you have used ${percent}% of it. Only ${left} is left.`,
          `Aap abhi budget ke andar hain, lekin ${percent}% use ho chuka hai. Sirf ${left} bacha hai.`,
        ),
      );
    } else {
      const left = money(limit.sub(spent).toNumber());
      lines.push(say(`Yes, you are within budget with ${left} left.`, `Haan, aap budget ke andar hain aur ${left} bacha hai.`));
    }

    if (status !== "OK" && top) {
      lines.push(
        say(
          `Your biggest spend is ${categoryLabel(top.category)} (${top.percent}%). Cutting there will help the most.`,
          `Sabse bada kharcha ${categoryLabel(top.category)} (${top.percent}%) hai. Wahin kam karne se sabse zyada fayda hoga.`,
        ),
      );
    }
  }

  for (const a of budgets.alerts.filter((x) => x.category !== "ALL").slice(0, 2)) {
    lines.push(`- ${a.message}`);
  }
  return lines.join("\n");
}

async function subscriptionCost(userId: string, say: Say): Promise<string> {
  const data = await listSubscriptions(userId);
  const active = data.items.filter((i) => i.status === "ACTIVE");

  if (active.length === 0) {
    return say(
      "You have no active subscriptions in PaySync. Add them in the Subscription Tracker to see your recurring cost.",
      "PaySync mein aapki koi active subscription nahi hai. Recurring kharcha dekhne ke liye Subscription Tracker mein add kijiye.",
    );
  }

  const monthly = Number(data.summary.monthlyCost);
  const yearly = Number(data.summary.yearlyCost);
  const head = say(
    `You have ${active.length} active ${active.length === 1 ? "subscription" : "subscriptions"} costing about ${money(monthly)} a month (${money(yearly)} a year).`,
    `Aapki ${active.length} active subscriptions par lagbhag ${money(monthly)} mahina (${money(yearly)} saal) kharch ho raha hai.`,
  );
  const lines = [...active]
    .sort((a, b) => Number(b.monthlyCost) - Number(a.monthlyCost))
    .slice(0, 5)
    .map((s) => `- ${s.name}: ${money(Number(s.monthlyCost))} ${say("a month", "mahina")}`);

  const out = [head, ...lines];
  const pending = data.summary.dueSoonCount + data.summary.overdueCount;
  if (pending > 0) {
    out.push(
      say(
        `${pending} ${pending === 1 ? "payment is" : "payments are"} due soon or overdue.`,
        `${pending} payment jaldi due hai ya overdue hai.`,
      ),
    );
  }
  return out.join("\n");
}

async function walletBalance(userId: string, say: Say): Promise<string> {
  const wallet = await getWalletByUserId(userId);
  const text = money(wallet.balance.toNumber());
  return say(
    `You have ${text} in your PaySync wallet. It is simulated money.`,
    `Aapke PaySync wallet mein ${text} hain. Ye simulated paisa hai.`,
  );
}

async function monthSummary(userId: string, ym: string, say: Say): Promise<string> {
  const [s, ins] = await Promise.all([getSummary(userId, ym), getInsights(userId, ym)]);
  const label = monthLabel(ym);
  const income = s.income.toNumber();
  const expense = s.expense.toNumber();
  const net = s.net.toNumber();

  if (income === 0 && expense === 0) {
    return say(
      `There are no income or expense records for ${label} yet.`,
      `${label} ke liye abhi koi income ya kharcha record nahi hai.`,
    );
  }

  const lines = [
    say(`Summary for ${label}:`, `${label} ka summary:`),
    say(`- Income: ${money(income)}`, `- Income: ${money(income)}`),
    say(`- Expenses: ${money(expense)}`, `- Kharcha: ${money(expense)}`),
    say(`- Net savings: ${money(net)}`, `- Net bachat: ${money(net)}`),
  ];
  if (income > 0) {
    lines.push(say(`- Savings rate: ${round1((net / income) * 100)}%`, `- Bachat dar: ${round1((net / income) * 100)}%`));
  }
  const top = s.expenseByCategory[0];
  if (top) {
    lines.push(
      say(
        `- Top category: ${categoryLabel(top.category)} (${top.percent}%)`,
        `- Sabse bada category: ${categoryLabel(top.category)} (${top.percent}%)`,
      ),
    );
  }
  const highlights = ins.insights.filter((i) => i.id !== "no-data").slice(0, 2);
  if (highlights.length > 0) {
    lines.push(say("Highlights:", "Khaas baatein:"));
    for (const h of highlights) lines.push(`- ${h.title}`);
  }
  return lines.join("\n");
}

async function savingsTips(userId: string, ym: string, say: Say): Promise<string> {
  const [s, subs, budgets] = await Promise.all([
    getSummary(userId, ym),
    listSubscriptions(userId),
    getBudgetStatus(userId, ym),
  ]);
  const income = s.income.toNumber();
  const expense = s.expense.toNumber();
  const net = s.net.toNumber();

  if (income === 0 && expense === 0) {
    return say(
      "Add your income and expenses first, then I can suggest where to save.",
      "Pehle apni income aur kharche add kijiye, phir main bachat ke suggestions de paunga.",
    );
  }

  const tips: string[] = [];

  const top = s.expenseByCategory[0];
  if (top && top.percent >= 30) {
    const name = categoryLabel(top.category);
    const total = top.total.toNumber();
    const cut = Math.round(total * 0.1 * 100) / 100;
    tips.push(
      say(
        `${name} is ${top.percent}% of your spending (${money(total)}). Cutting it by 10% would save about ${money(cut)}.`,
        `${name} aapke kharche ka ${top.percent}% hai (${money(total)}). Ismein 10% kam karne se lagbhag ${money(cut)} bachenge.`,
      ),
    );
  }

  const subMonthly = Number(subs.summary.monthlyCost);
  if (subMonthly > 0) {
    tips.push(
      say(
        `Your active subscriptions cost ${money(subMonthly)} a month. Cancel the ones you rarely use.`,
        `Aapki active subscriptions par ${money(subMonthly)} mahina lagta hai. Jo kam use hoti hain unhe cancel kijiye.`,
      ),
    );
  }

  if (income > 0) {
    if (net < 0) {
      tips.push(
        say(
          `You spent ${money(-net)} more than you earned this month. Reducing non-essential spending is the first step.`,
          `Is mahine aapne kamai se ${money(-net)} zyada kharch kiye. Gair-zaroori kharche kam karna pehla kadam hai.`,
        ),
      );
    } else {
      const rate = round1((net / income) * 100);
      if (rate < 20) {
        const need = Math.round((income * 0.2 - net) * 100) / 100;
        tips.push(
          say(
            `Your savings rate is ${rate}%. To reach the common 20% target you would need to save ${money(need)} more a month.`,
            `Aapki bachat dar ${rate}% hai. 20% ke target tak pahunchne ke liye mahine mein ${money(need)} aur bachane honge.`,
          ),
        );
      } else {
        tips.push(say(`Your savings rate is ${rate}%, which is healthy. Keep it up.`, `Aapki bachat dar ${rate}% hai, jo achhi hai. Aise hi rakhiye.`));
      }
    }
  }

  for (const a of budgets.alerts.filter((x) => x.status === "EXCEEDED").slice(0, 2)) {
    tips.push(a.message);
  }

  if (tips.length === 0) {
    tips.push(
      say(
        "Your spending looks balanced. Set category budgets in Budget Manager to stay on track.",
        "Aapka kharcha santulit lag raha hai. Budget Manager mein category budgets set karke track par rahiye.",
      ),
    );
  }

  return [
    say("Here are some tips based on your own numbers:", "Aapke apne numbers ke hisaab se kuch suggestions:"),
    ...tips.map((t, i) => `${i + 1}. ${t}`),
  ].join("\n");
}

async function recentTransactions(userId: string, say: Say): Promise<string> {
  const page = await listTransactions(userId, { page: 1, limit: 5 });
  if (page.items.length === 0) {
    return say("You have no wallet transactions yet.", "Aapka abhi tak koi wallet transaction nahi hai.");
  }

  const lines = page.items.map((t) => {
    const amt = money(t.amount.toNumber());
    const when = dayLabel(t.createdAt);
    let text: string;
    if (t.type === "TOPUP") {
      text = say(`Added ${amt} to wallet`, `Wallet mein ${amt} add kiye`);
    } else if (t.type === "REFUND") {
      text =
        t.direction === "CREDIT"
          ? say(`Refund of ${amt} from ${t.counterparty}`, `${t.counterparty} se ${amt} ka refund mila`)
          : say(`Refund of ${amt} to ${t.counterparty}`, `${t.counterparty} ko ${amt} ka refund diya`);
    } else {
      text =
        t.direction === "CREDIT"
          ? say(`Received ${amt} from ${t.counterparty}`, `${t.counterparty} se ${amt} mile`)
          : say(`Sent ${amt} to ${t.counterparty}`, `${t.counterparty} ko ${amt} bheje`);
    }
    return `- ${text} (${when})`;
  });
  return [say("Your latest wallet transactions:", "Aapke latest wallet transactions:"), ...lines].join("\n");
}

async function upcomingPayments(userId: string, say: Say): Promise<string> {
  const data = await listSubscriptions(userId);
  const active = data.items.filter((i) => i.status === "ACTIVE");
  if (active.length === 0) {
    return say(
      "You have no active subscriptions, so nothing is due.",
      "Aapki koi active subscription nahi hai, isliye kuch due nahi hai.",
    );
  }

  const lines = active.slice(0, 5).map((s) => {
    const d = s.daysUntilDue ?? 0;
    const when =
      d < 0
        ? say(`${-d} day(s) overdue`, `${-d} din se overdue`)
        : d === 0
          ? say("due today", "aaj due hai")
          : say(`due in ${d} day(s)`, `${d} din mein due`);
    return `- ${s.name}: ${money(s.amount.toNumber())} ${say("on", "ko")} ${ymdLabel(s.nextPaymentDate)} (${when})`;
  });
  return [say("Your upcoming subscription payments:", "Aapki aane wali subscription payments:"), ...lines].join("\n");
}

async function groupBalances(userId: string, say: Say): Promise<string> {
  const groups = await listGroups(userId);
  if (groups.length === 0) {
    return say(
      "You are not in any group yet. Create one in Split Bills and add your friends.",
      "Aap abhi kisi group mein nahi hain. Split Bills mein group banakar dosto ko add kijiye.",
    );
  }

  const details = await Promise.all(groups.slice(0, 5).map((g) => getGroupDetail(userId, g.id)));
  const lines: string[] = [say("Your group balances:", "Aapke group balances:")];

  for (const d of details) {
    const mine = Number(d.myBalance);
    const status =
      mine > 0
        ? say(`you are owed ${money(mine)}`, `aapko ${money(mine)} milne hain`)
        : mine < 0
          ? say(`you owe ${money(-mine)}`, `aapko ${money(-mine)} dene hain`)
          : say("all settled", "sab settle hai");
    lines.push(`- ${d.group.name}: ${status}`);

    for (const s of d.suggestions) {
      const amt = money(Number(s.amount));
      if (s.from.userId === userId) {
        lines.push(`  ${say(`Pay ${s.to.name} ${amt}`, `${s.to.name} ko ${amt} dijiye`)}`);
      } else if (s.to.userId === userId) {
        lines.push(`  ${say(`${s.from.name} should pay you ${amt}`, `${s.from.name} ko aapko ${amt} dene hain`)}`);
      }
    }
  }
  return lines.join("\n");
}

function change(current: number, previous: number): string {
  if (previous <= 0) return "";
  const pct = round1(((current - previous) / previous) * 100);
  return ` (${pct >= 0 ? "+" : ""}${pct}%)`;
}

async function compareMonths(userId: string, say: Say): Promise<string> {
  const cur = currentIstMonth();
  const prev = addMonths(cur, -1);
  const [a, b] = await Promise.all([getSummary(userId, cur), getSummary(userId, prev)]);

  const ea = a.expense.toNumber();
  const eb = b.expense.toNumber();
  const ia = a.income.toNumber();
  const ib = b.income.toNumber();

  if (ea === 0 && eb === 0 && ia === 0 && ib === 0) {
    return say(
      "There is no data for this month or last month yet.",
      "Is mahine ya pichle mahine ka abhi koi data nahi hai.",
    );
  }

  const lines = [say(`${monthLabel(cur)} vs ${monthLabel(prev)}:`, `${monthLabel(cur)} aur ${monthLabel(prev)} ki tulna:`)];
  lines.push(say(`- Expenses: ${money(ea)} vs ${money(eb)}${change(ea, eb)}`, `- Kharcha: ${money(ea)} vs ${money(eb)}${change(ea, eb)}`));
  lines.push(say(`- Income: ${money(ia)} vs ${money(ib)}${change(ia, ib)}`, `- Income: ${money(ia)} vs ${money(ib)}${change(ia, ib)}`));

  const prevMap = new Map<string, number>(
    b.expenseByCategory.map((c): [string, number] => [c.category, c.total.toNumber()]),
  );
  let biggest: { category: string; diff: number } | null = null;
  for (const c of a.expenseByCategory) {
    const diff = c.total.toNumber() - (prevMap.get(c.category) ?? 0);
    if (diff > 0 && (!biggest || diff > biggest.diff)) {
      biggest = { category: c.category, diff };
    }
  }
  if (biggest) {
    lines.push(
      say(
        `- Biggest increase: ${categoryLabel(biggest.category)} (+${money(biggest.diff)})`,
        `- Sabse zyada badhotri: ${categoryLabel(biggest.category)} (+${money(biggest.diff)})`,
      ),
    );
  }
  return lines.join("\n");
}

function helpText(say: Say): string {
  return say(
    [
      "I answer questions about your own PaySync data. You can ask, for example:",
      "- Where did I spend the most this month?",
      "- Am I within my budget of ₹15,000?",
      "- How much do I spend on subscriptions?",
      "- What is my wallet balance?",
      "- Show my recent transactions",
      "- Compare this month with last month",
      "- Give me tips to save more",
    ].join("\n"),
    [
      "Main aapke apne PaySync data ke sawalon ka jawab deta hoon. Aap puch sakte hain, jaise:",
      "- Maine is month sabse zyada paise kahan spend kiye?",
      "- Mera monthly budget ₹15,000 hai. Kya main budget ke andar hoon?",
      "- Mere monthly subscriptions par kitna kharcha ho raha hai?",
      "- Mere wallet mein kitne paise hain?",
      "- Pichle month ka summary batao",
      "- Savings badhane ke tips do",
    ].join("\n"),
  );
}

async function answerWithRules(userId: string, question: string): Promise<AssistantReply> {
  const parsed = parseQuestion(question);
  const say: Say = (english, hinglish) => (parsed.language === "hinglish" ? hinglish : english);
  const current = currentIstMonth();
  const ym = parsed.period === "LAST_MONTH" ? addMonths(current, -1) : current;

  let answer: string;
  switch (parsed.intent) {
    case "TOP_SPENDING":
      answer = await topSpending(userId, ym, say);
      break;
    case "BUDGET_STATUS":
      answer = await budgetStatus(userId, ym, parsed.amount, say);
      break;
    case "SUBSCRIPTION_COST":
      answer = await subscriptionCost(userId, say);
      break;
    case "WALLET_BALANCE":
      answer = await walletBalance(userId, say);
      break;
    case "MONTH_SUMMARY":
      answer = await monthSummary(userId, ym, say);
      break;
    case "SAVINGS_TIPS":
      answer = await savingsTips(userId, ym, say);
      break;
    case "RECENT_TRANSACTIONS":
      answer = await recentTransactions(userId, say);
      break;
    case "UPCOMING_PAYMENTS":
      answer = await upcomingPayments(userId, say);
      break;
    case "GROUP_BALANCES":
      answer = await groupBalances(userId, say);
      break;
    case "COMPARE_MONTHS":
      answer = await compareMonths(userId, say);
      break;
    default:
      answer = helpText(say);
  }

  return {
    answer,
    intent: parsed.intent,
    period: parsed.period,
    sources: SOURCES[parsed.intent],
    generatedBy: "rules",
  };
}

// Gemini key ho to AI jawab (rules ka sahi data base banta hai); warna ya koi dikkat ho to rule-based jawab
export async function answerQuestion(userId: string, question: string): Promise<AssistantReply> {
  const rules = await answerWithRules(userId, question);
  if (!geminiEnabled() || !allowLlm(userId)) return rules;
  const ai = await askGemini(userId, question, rules.intent === "HELP" ? null : rules.answer);
  return ai ? { ...rules, answer: ai, generatedBy: "gemini" } : rules;
}
