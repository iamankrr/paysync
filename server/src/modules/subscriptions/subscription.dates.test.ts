import assert from "node:assert/strict";
import test from "node:test";
import { Prisma } from "@prisma/client";
import {
  addCycle,
  classifyDue,
  diffDays,
  isValidYmd,
  monthlyCost,
  todayIst,
  yearlyCost,
} from "./subscription.dates";

test("monthly on the 31st: Jan 31 -> Feb 28 -> Mar 31 (no drift)", () => {
  const feb = addCycle("2026-01-31", "MONTHLY", 31);
  assert.equal(feb, "2026-02-28");
  assert.equal(addCycle(feb, "MONTHLY", 31), "2026-03-31");
});

test("monthly in a leap year: Jan 31 2028 -> Feb 29 2028", () => {
  assert.equal(addCycle("2028-01-31", "MONTHLY", 31), "2028-02-29");
});

test("quarterly: Nov 30 -> Feb 28 -> May 30", () => {
  const feb = addCycle("2026-11-30", "QUARTERLY", 30);
  assert.equal(feb, "2027-02-28");
  assert.equal(addCycle(feb, "QUARTERLY", 30), "2027-05-30");
});

test("yearly on Feb 29: 28 Feb in normal years and back to 29 Feb in 2032", () => {
  let date = "2028-02-29";
  const seen: string[] = [];
  for (let i = 0; i < 4; i++) {
    date = addCycle(date, "YEARLY", 29);
    seen.push(date);
  }
  assert.deepEqual(seen, ["2029-02-28", "2030-02-28", "2031-02-28", "2032-02-29"]);
});

test("weekly crosses the year boundary: Dec 28 -> Jan 4", () => {
  assert.equal(addCycle("2026-12-28", "WEEKLY", 28), "2027-01-04");
});

test("monthly crosses the year boundary: Dec 15 -> Jan 15", () => {
  assert.equal(addCycle("2026-12-15", "MONTHLY", 15), "2027-01-15");
});

test("classifyDue: overdue, today, 7 days and 8 days away", () => {
  const today = "2026-11-21";
  assert.deepEqual(classifyDue("2026-11-20", today), { days: -1, status: "OVERDUE" });
  assert.deepEqual(classifyDue("2026-11-21", today), { days: 0, status: "DUE_SOON" });
  assert.deepEqual(classifyDue("2026-11-28", today), { days: 7, status: "DUE_SOON" });
  assert.deepEqual(classifyDue("2026-11-29", today), { days: 8, status: "UPCOMING" });
  assert.equal(diffDays("2026-11-21", "2026-12-01"), 10);
});

test("dates: validation and the IST day boundary", () => {
  assert.equal(isValidYmd("2028-02-29"), true);
  assert.equal(isValidYmd("2026-02-30"), false);
  assert.equal(isValidYmd("2026-2-3"), false);
  assert.equal(isValidYmd("abc"), false);
  assert.equal(todayIst(new Date("2026-11-20T18:29:00Z")), "2026-11-20");
  assert.equal(todayIst(new Date("2026-11-20T19:00:00Z")), "2026-11-21");
});

test("costs: weekly 100 -> 433.33 a month, yearly 1499 -> 124.92 a month, quarterly 300 -> 100", () => {
  const D = (v: string) => new Prisma.Decimal(v);
  assert.equal(monthlyCost(D("100"), "WEEKLY").toFixed(2), "433.33");
  assert.equal(yearlyCost(D("100"), "WEEKLY").toFixed(2), "5200.00");
  assert.equal(monthlyCost(D("1499"), "YEARLY").toFixed(2), "124.92");
  assert.equal(monthlyCost(D("300"), "QUARTERLY").toFixed(2), "100.00");
  assert.equal(monthlyCost(D("649"), "MONTHLY").toFixed(2), "649.00");
});
