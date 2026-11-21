import { Prisma } from "@prisma/client";

export type BillingCycleName = "WEEKLY" | "MONTHLY" | "QUARTERLY" | "YEARLY";
export type DueStatus = "OVERDUE" | "DUE_SOON" | "UPCOMING";

// Saari dates "YYYY-MM-DD" strings hain, taaki timezone ka jhanjhat na ho
const DAY_MS = 24 * 60 * 60 * 1000;
const YMD_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const pad = (n: number) => String(n).padStart(2, "0");

export function isValidYmd(value: string): boolean {
  const m = YMD_RE.exec(value);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

function parse(ymd: string): [number, number, number] {
  const m = YMD_RE.exec(ymd);
  if (!m) throw new Error(`Invalid date: ${ymd}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

// month 1 se 12
export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function addDays(ymd: string, n: number): string {
  const [y, m, d] = parse(ymd);
  return new Date(Date.UTC(y, m - 1, d) + n * DAY_MS).toISOString().slice(0, 10);
}

// b - a, din mein
export function diffDays(a: string, b: string): number {
  const [ay, am, ad] = parse(a);
  const [by, bm, bd] = parse(b);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / DAY_MS);
}

// India mein abhi kaun sa din hai (IST = UTC+5:30)
export function todayIst(now: Date = new Date()): string {
  return new Date(now.getTime() + 330 * 60 * 1000).toISOString().slice(0, 10);
}

// anchorDay: subscription jis din-of-month par shuru hua. Chhote mahine mein clamp hota hai
// (31 Jan -> 28 Feb), lekin agle mahine phir 31 par wapas aata hai
function addMonthsClamped(ymd: string, months: number, anchorDay: number): string {
  const [y, m] = parse(ymd);
  const idx = y * 12 + (m - 1) + months;
  const ty = Math.floor(idx / 12);
  const tm = (idx % 12) + 1;
  const day = Math.min(anchorDay, daysInMonth(ty, tm));
  return `${ty}-${pad(tm)}-${pad(day)}`;
}

export function addCycle(ymd: string, cycle: BillingCycleName, anchorDay: number): string {
  switch (cycle) {
    case "WEEKLY":
      return addDays(ymd, 7);
    case "MONTHLY":
      return addMonthsClamped(ymd, 1, anchorDay);
    case "QUARTERLY":
      return addMonthsClamped(ymd, 3, anchorDay);
    case "YEARLY":
      return addMonthsClamped(ymd, 12, anchorDay);
  }
}

// OVERDUE: due date nikal chuki. DUE_SOON: aaj se 7 din ke andar. Baaki UPCOMING
export function classifyDue(due: string, today: string, windowDays = 7): { days: number; status: DueStatus } {
  const days = diffDays(today, due);
  if (days < 0) return { days, status: "OVERDUE" };
  if (days <= windowDays) return { days, status: "DUE_SOON" };
  return { days, status: "UPCOMING" };
}

const PER_YEAR: Record<BillingCycleName, number> = { WEEKLY: 52, MONTHLY: 12, QUARTERLY: 4, YEARLY: 1 };

export function yearlyCost(amount: Prisma.Decimal, cycle: BillingCycleName): Prisma.Decimal {
  return amount.mul(PER_YEAR[cycle]);
}

export function monthlyCost(amount: Prisma.Decimal, cycle: BillingCycleName): Prisma.Decimal {
  return yearlyCost(amount, cycle).div(12).toDecimalPlaces(2);
}
