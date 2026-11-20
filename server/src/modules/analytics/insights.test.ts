import assert from "node:assert/strict";
import test from "node:test";
import { buildInsights, type Insight, type InsightInput } from "./insights";

const base: InsightInput = {
  income: 40000,
  expense: 15449,
  prevExpense: 11300,
  categories: [
    { category: "RENT", total: 10000, percent: 64.7 },
    { category: "SHOPPING", total: 3000, percent: 19.4 },
    { category: "FOOD", total: 1500, percent: 9.7 },
    { category: "SUBSCRIPTIONS", total: 649, percent: 4.2 },
  ],
  prevCategories: { RENT: 10000, FOOD: 800, SHOPPING: 500 },
  budgetAlerts: [],
};

const byId = (list: Insight[], id: string) => list.find((i) => i.id === id);

test("no income and no expense -> a single no-data insight", () => {
  const out = buildInsights({ ...base, income: 0, expense: 0, categories: [], prevCategories: {} });
  assert.deepEqual(out.map((i) => i.id), ["no-data"]);
});

test("savings: 61.4% is a success", () => {
  const s = byId(buildInsights(base), "savings");
  assert.equal(s?.type, "success");
  assert.ok(s?.message.includes("61.4%"));
});

test("savings: expenses above income is a warning", () => {
  const s = byId(buildInsights({ ...base, income: 1000, expense: 1500, prevExpense: 0 }), "savings");
  assert.equal(s?.type, "warning");
});

test("savings: 10% is info (below the 20% target)", () => {
  const s = byId(buildInsights({ ...base, income: 10000, expense: 9000, prevExpense: 0 }), "savings");
  assert.equal(s?.type, "info");
  assert.ok(s?.message.includes("10%"));
});

test("spending up 36.7% vs last month is a warning", () => {
  const s = byId(buildInsights(base), "spending-change");
  assert.equal(s?.type, "warning");
  assert.ok(s?.title.includes("36.7%"));
});

test("spending down 20.4% vs last month is a success", () => {
  const s = byId(buildInsights({ ...base, expense: 9000 }), "spending-change");
  assert.equal(s?.type, "success");
  assert.ok(s?.title.includes("20.4%"));
});

test("category jump picks the biggest increase (Shopping, not Food)", () => {
  const s = byId(buildInsights(base), "category-jump");
  assert.equal(s?.type, "warning");
  assert.ok(s?.message.includes("Shopping"));
});

test("top-category insight appears only when one category is 40% or more", () => {
  const spread = {
    ...base,
    categories: [
      { category: "FOOD", total: 3000, percent: 30 },
      { category: "RENT", total: 2500, percent: 25 },
    ],
  };
  assert.equal(byId(buildInsights(spread), "top-category"), undefined);
  assert.ok(byId(buildInsights(base), "top-category")?.message.includes("Rent"));
});

test("budget alerts: EXCEEDED is a warning, WARNING is info, and warnings are listed first", () => {
  const out = buildInsights({
    ...base,
    budgetAlerts: [
      { category: "FOOD", label: "Food", status: "EXCEEDED", message: "Food budget exceeded by ₹500.00" },
      { category: "RENT", label: "Rent", status: "WARNING", message: "Rent budget is 100% used" },
    ],
  });
  assert.equal(byId(out, "budget-FOOD")?.type, "warning");
  assert.equal(byId(out, "budget-RENT")?.type, "info");
  assert.equal(out[0].type, "warning");
  assert.equal(out[out.length - 1].type, "success");
});
