import { Prisma } from "@prisma/client";

export type BudgetStatusName = "OK" | "WARNING" | "EXCEEDED";

export interface BudgetAlert {
  category: string;
  label: string;
  status: "WARNING" | "EXCEEDED";
  message: string;
}

// WARNING: limit ka 80% ya usse zyada. EXCEEDED: limit se zyada (barabar hone par WARNING)
// Percent neeche ki taraf round hota hai, taaki 79.99% kabhi "80%" na dikhe
export function classify(
  spent: Prisma.Decimal,
  limit: Prisma.Decimal,
): { percent: number; status: BudgetStatusName } {
  const percent = spent.div(limit).mul(1000).floor().div(10).toNumber();

  if (spent.greaterThan(limit)) {
    return { percent, status: "EXCEEDED" };
  }
  if (spent.mul(100).greaterThanOrEqualTo(limit.mul(80))) {
    return { percent, status: "WARNING" };
  }
  return { percent, status: "OK" };
}
