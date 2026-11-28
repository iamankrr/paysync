import { ScheduleFrequency } from "@prisma/client";

const IST_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function istParts(d: Date) {
  const t = new Date(d.getTime() + IST_MS);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), day: t.getUTCDate(), h: t.getUTCHours(), min: t.getUTCMinutes() };
}

function fromIst(y: number, m: number, day: number, h: number, min: number): Date {
  return new Date(Date.UTC(y, m, day, h, min) - IST_MS);
}

export function nextOccurrence(from: Date, freq: ScheduleFrequency, dayOfMonth: number): Date {
  if (freq === "WEEKLY") return new Date(from.getTime() + 7 * DAY_MS);
  const p = istParts(from);
  let y = p.y;
  let m = p.m + 1;
  if (m > 11) {
    m = 0;
    y += 1;
  }
  const daysInMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return fromIst(y, m, Math.min(dayOfMonth, daysInMonth), p.h, p.min);
}

// Server band raha ho to chhooti hui dates skip: agla run hamesha "ab" ke baad
export function advancePastNow(occ: Date, freq: ScheduleFrequency, dayOfMonth: number, now: Date): Date | null {
  if (freq === "ONCE") return null;
  let n = nextOccurrence(occ, freq, dayOfMonth);
  let guard = 0;
  while (n <= now && guard++ < 2000) n = nextOccurrence(n, freq, dayOfMonth);
  return n;
}
