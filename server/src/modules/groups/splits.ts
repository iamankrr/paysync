// Saari calculation paise (integer) mein hoti hai. Float kabhi nahi.
export type Paise = number;

export interface Share {
  userId: string;
  amountPaise: Paise;
}

export interface Transfer {
  fromUserId: string;
  toUserId: string;
  amountPaise: Paise;
}

export interface ExpenseRecord {
  paidBy: Share[];
  splits: Share[];
}

export class SplitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SplitError";
  }
}

export function toPaise(rupees: number): Paise {
  if (!Number.isFinite(rupees)) {
    throw new SplitError("Invalid amount");
  }
  const paise = Math.round(rupees * 100);
  if (Math.abs(rupees * 100 - paise) > 1e-6) {
    throw new SplitError("Amount can have at most 2 decimal places");
  }
  return paise;
}

export function fromPaise(paise: Paise): string {
  return (paise / 100).toFixed(2);
}

function assertPaise(value: number, label: string, allowZero = false): void {
  if (!Number.isSafeInteger(value) || value < 0 || (!allowZero && value === 0)) {
    throw new SplitError(`${label} must be a positive whole number of paise`);
  }
}

function assertUniqueUsers(ids: string[]): void {
  if (new Set(ids).size !== ids.length) {
    throw new SplitError("A member cannot appear twice in the same split");
  }
}

function sumOf(shares: Share[]): Paise {
  return shares.reduce((total, s) => total + s.amountPaise, 0);
}

// Barabar split. Bacha hua paisa pehle members ko ek-ek karke milta hai
export function splitEqual(totalPaise: Paise, userIds: string[]): Share[] {
  assertPaise(totalPaise, "Total");
  if (userIds.length === 0) {
    throw new SplitError("At least one member is required");
  }
  assertUniqueUsers(userIds);

  const base = Math.floor(totalPaise / userIds.length);
  const remainder = totalPaise - base * userIds.length;
  return userIds.map((userId, i) => ({ userId, amountPaise: base + (i < remainder ? 1 : 0) }));
}

// Alag-alag amount. Jod hamesha total ke barabar hona chahiye
export function splitExact(totalPaise: Paise, shares: Share[]): Share[] {
  assertPaise(totalPaise, "Total");
  if (shares.length === 0) {
    throw new SplitError("At least one member is required");
  }
  assertUniqueUsers(shares.map((s) => s.userId));
  for (const s of shares) {
    assertPaise(s.amountPaise, "Share", true);
  }

  const sum = sumOf(shares);
  if (sum !== totalPaise) {
    throw new SplitError(
      `Shares add up to ₹${fromPaise(sum)} but the total is ₹${fromPaise(totalPaise)}`,
    );
  }
  return shares.map((s) => ({ ...s }));
}

// Percentage split. Percent ko basis points (1% = 100) mein badalte hain, phir
// largest-remainder method se bacha hua paisa baantte hain
export function splitByPercent(
  totalPaise: Paise,
  entries: { userId: string; percent: number }[],
): Share[] {
  assertPaise(totalPaise, "Total");
  if (entries.length === 0) {
    throw new SplitError("At least one member is required");
  }
  assertUniqueUsers(entries.map((e) => e.userId));

  const bps = entries.map((e) => {
    if (!Number.isFinite(e.percent) || e.percent < 0) {
      throw new SplitError("Percentages must be 0 or more");
    }
    const bp = Math.round(e.percent * 100);
    if (Math.abs(e.percent * 100 - bp) > 1e-6) {
      throw new SplitError("Percentages can have at most 2 decimal places");
    }
    return bp;
  });

  const totalBp = bps.reduce((a, b) => a + b, 0);
  if (totalBp !== 10000) {
    throw new SplitError(`Percentages must add up to 100 (got ${totalBp / 100})`);
  }

  const amounts = bps.map((bp) => Math.floor((totalPaise * bp) / 10000));
  const remainders = bps.map((bp) => (totalPaise * bp) % 10000);
  let leftover = totalPaise - amounts.reduce((a, b) => a + b, 0);

  const order = entries.map((_, i) => i).sort((a, b) => remainders[b] - remainders[a] || a - b);
  for (const i of order) {
    if (leftover <= 0) break;
    amounts[i] += 1;
    leftover -= 1;
  }

  return entries.map((e, i) => ({ userId: e.userId, amountPaise: amounts[i] }));
}

// Net balance: positive = usse paise milne hain, negative = usse dene hain
export function computeNetBalances(
  expenses: ExpenseRecord[],
  settlements: Transfer[] = [],
): Map<string, Paise> {
  const net = new Map<string, Paise>();
  const add = (userId: string, delta: Paise) => net.set(userId, (net.get(userId) ?? 0) + delta);

  for (const expense of expenses) {
    const paid = sumOf(expense.paidBy);
    const owed = sumOf(expense.splits);
    if (paid !== owed) {
      throw new SplitError(
        `Paid amount ₹${fromPaise(paid)} does not match the split total ₹${fromPaise(owed)}`,
      );
    }
    for (const p of expense.paidBy) add(p.userId, p.amountPaise);
    for (const s of expense.splits) add(s.userId, -s.amountPaise);
  }

  // Jo paise wapas diye ja chuke hain: dene wale ka balance badhta hai, lene wale ka ghatta hai
  for (const t of settlements) {
    assertPaise(t.amountPaise, "Settlement");
    add(t.fromUserId, t.amountPaise);
    add(t.toUserId, -t.amountPaise);
  }

  return net;
}

// Greedy: sabse bade lene wale ko sabse bade dene wale se match karo
export function suggestSettlements(net: Map<string, Paise>): Transfer[] {
  let total = 0;
  for (const v of net.values()) total += v;
  if (total !== 0) {
    throw new SplitError("Balances do not add up to zero");
  }

  const creditors = [...net]
    .filter(([, v]) => v > 0)
    .map(([userId, amountPaise]) => ({ userId, amountPaise }));
  const debtors = [...net]
    .filter(([, v]) => v < 0)
    .map(([userId, v]) => ({ userId, amountPaise: -v }));

  const byAmount = (a: { userId: string; amountPaise: Paise }, b: { userId: string; amountPaise: Paise }) =>
    b.amountPaise - a.amountPaise || (a.userId < b.userId ? -1 : a.userId > b.userId ? 1 : 0);

  const transfers: Transfer[] = [];
  while (creditors.length > 0 && debtors.length > 0) {
    creditors.sort(byAmount);
    debtors.sort(byAmount);
    const creditor = creditors[0];
    const debtor = debtors[0];
    const amount = Math.min(creditor.amountPaise, debtor.amountPaise);

    transfers.push({ fromUserId: debtor.userId, toUserId: creditor.userId, amountPaise: amount });
    creditor.amountPaise -= amount;
    debtor.amountPaise -= amount;

    if (creditor.amountPaise === 0) creditors.shift();
    if (debtor.amountPaise === 0) debtors.shift();
  }
  return transfers;
}
