import assert from "node:assert/strict";
import test from "node:test";
import { parseQuestion, type Intent } from "./assistant.intents";

const CASES: { q: string; intent: Intent }[] = [
  { q: "Maine is month sabse zyada paise kahan spend kiye?", intent: "TOP_SPENDING" },
  { q: "Mera monthly budget ₹15,000 hai. Kya main budget ke andar hoon?", intent: "BUDGET_STATUS" },
  { q: "Mere monthly subscriptions par kitna kharcha ho raha hai?", intent: "SUBSCRIPTION_COST" },
  { q: "what is my wallet balance", intent: "WALLET_BALANCE" },
  { q: "show my last transactions", intent: "RECENT_TRANSACTIONS" },
  { q: "upcoming payments", intent: "UPCOMING_PAYMENTS" },
  { q: "pichle month ka summary batao", intent: "MONTH_SUMMARY" },
  { q: "compare with last month", intent: "COMPARE_MONTHS" },
  { q: "give me tips to save more", intent: "SAVINGS_TIPS" },
  { q: "kisko paise dene hain group mein", intent: "GROUP_BALANCES" },
  { q: "hello", intent: "HELP" },
  { q: "asdf qwerty", intent: "HELP" },
  { q: "am I within my budget", intent: "BUDGET_STATUS" },
  { q: "how much did I spend this month", intent: "MONTH_SUMMARY" },
  { q: "where did I spend the most", intent: "TOP_SPENDING" },
  { q: "my budget is 20k am i over it", intent: "BUDGET_STATUS" },
  { q: "kitna kharcha hua", intent: "MONTH_SUMMARY" },
  { q: "who owes me money", intent: "GROUP_BALANCES" },
  { q: "mera balance kitna hai", intent: "WALLET_BALANCE" },
  { q: "netflix aur spotify ka kharcha", intent: "SUBSCRIPTION_COST" },
];

test("every sample question maps to the right intent", () => {
  for (const c of CASES) {
    assert.equal(parseQuestion(c.q).intent, c.intent, `"${c.q}"`);
  }
});

test("amounts: rupee sign, rs, k, lakh, hazar, rupees and no amount", () => {
  assert.equal(parseQuestion("Mera monthly budget ₹15,000 hai").amount, 15000);
  assert.equal(parseQuestion("my budget is rs 1,25,000").amount, 125000);
  assert.equal(parseQuestion("budget 20k").amount, 20000);
  assert.equal(parseQuestion("budget is 2 lakh").amount, 200000);
  assert.equal(parseQuestion("budget 20 hazar hai").amount, 20000);
  assert.equal(parseQuestion("budget 15000 rupees").amount, 15000);
  assert.equal(parseQuestion("show my last 5 transactions").amount, null);
  assert.equal(parseQuestion("am i within my budget").amount, null);
});

test("period: last month phrases in English and Hinglish, otherwise this month", () => {
  assert.equal(parseQuestion("pichle month ka summary batao").period, "LAST_MONTH");
  assert.equal(parseQuestion("pichhle mahine ka kharcha").period, "LAST_MONTH");
  assert.equal(parseQuestion("previous month summary").period, "LAST_MONTH");
  assert.equal(parseQuestion("last month ka kharcha kitna tha").period, "LAST_MONTH");
  assert.equal(parseQuestion("Maine is month sabse zyada paise kahan spend kiye?").period, "THIS_MONTH");
  assert.equal(parseQuestion("show my last transactions").period, "THIS_MONTH");
});

test("language: Hinglish words switch the reply language", () => {
  assert.equal(parseQuestion("Maine is month sabse zyada paise kahan spend kiye?").language, "hinglish");
  assert.equal(parseQuestion("mera balance kitna hai").language, "hinglish");
  assert.equal(parseQuestion("give me tips to save more").language, "english");
  assert.equal(parseQuestion("what is my wallet balance").language, "english");
});
