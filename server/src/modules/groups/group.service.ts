import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/ApiError";
import { findRecipient } from "../wallet/transfer.service";
import type { CreateGroupExpenseInput, SettlementInput } from "./group.schema";
import {
  SplitError,
  computeNetBalances,
  fromPaise,
  splitByPercent,
  splitEqual,
  splitExact,
  suggestSettlements,
  toPaise,
  type ExpenseRecord,
  type Paise,
  type Share,
} from "./splits";

type Db = Prisma.TransactionClient;

const decToPaise = (d: Prisma.Decimal): Paise => Math.round(d.mul(100).toNumber());
const paiseToDec = (p: Paise): Prisma.Decimal => new Prisma.Decimal(fromPaise(p));

// splits.ts ke SplitError ko 400 response bana deta hai
function asApiError<T>(fn: () => T): T {
  try {
    return fn();
  } catch (error) {
    if (error instanceof SplitError) {
      throw new ApiError(400, error.message);
    }
    throw error;
  }
}

// Group ke data par kaam shuru karne se pehle row lock: do requests ek saath balance nahi bigaad sakti
async function lockGroup(tx: Db, groupId: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM expense_groups WHERE id = ${groupId} FOR UPDATE`;
}

// Non-member ko 404 dete hain, taaki group ka existence bhi na pata chale
async function requireMembership(db: Db, groupId: string, userId: string): Promise<void> {
  const member = await db.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId } },
    select: { id: true },
  });
  if (!member) {
    throw new ApiError(404, "Group not found");
  }
}

async function loadNet(db: Db, groupId: string): Promise<Map<string, Paise>> {
  const expenses = await db.groupExpense.findMany({
    where: { groupId },
    select: {
      payers: { select: { userId: true, amount: true } },
      splits: { select: { userId: true, amount: true } },
    },
  });
  const settlements = await db.settlement.findMany({
    where: { groupId },
    select: { fromUserId: true, toUserId: true, amount: true },
  });

  const records: ExpenseRecord[] = expenses.map((e) => ({
    paidBy: e.payers.map((p) => ({ userId: p.userId, amountPaise: decToPaise(p.amount) })),
    splits: e.splits.map((s) => ({ userId: s.userId, amountPaise: decToPaise(s.amount) })),
  }));
  const transfers = settlements.map((s) => ({
    fromUserId: s.fromUserId,
    toUserId: s.toUserId,
    amountPaise: decToPaise(s.amount),
  }));

  return computeNetBalances(records, transfers);
}

const expenseSelect = {
  id: true,
  description: true,
  totalAmount: true,
  splitType: true,
  date: true,
  createdAt: true,
  createdById: true,
  payers: { select: { userId: true, amount: true, user: { select: { name: true } } } },
  splits: { select: { userId: true, amount: true, user: { select: { name: true } } } },
} satisfies Prisma.GroupExpenseSelect;

type ExpenseRow = Prisma.GroupExpenseGetPayload<{ select: typeof expenseSelect }>;

function shapeExpense(e: ExpenseRow) {
  return {
    id: e.id,
    description: e.description,
    totalAmount: e.totalAmount,
    splitType: e.splitType,
    date: e.date,
    createdAt: e.createdAt,
    createdById: e.createdById,
    payers: e.payers.map((p) => ({ userId: p.userId, name: p.user.name, amount: p.amount })),
    splits: e.splits.map((s) => ({ userId: s.userId, name: s.user.name, amount: s.amount })),
  };
}

const pagination = (page: number, limit: number, total: number) => ({
  page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});

export async function createGroup(userId: string, name: string) {
  return prisma.expenseGroup.create({
    data: { name, createdById: userId, members: { create: { userId } } },
    select: { id: true, name: true, createdById: true, createdAt: true },
  });
}

export async function listGroups(userId: string) {
  const groups = await prisma.expenseGroup.findMany({
    where: { members: { some: { userId } } },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      createdById: true,
      createdAt: true,
      _count: { select: { members: true } },
    },
  });
  return groups.map((g) => ({
    id: g.id,
    name: g.name,
    createdById: g.createdById,
    createdAt: g.createdAt,
    memberCount: g._count.members,
  }));
}

export async function getGroupDetail(userId: string, groupId: string) {
  await requireMembership(prisma, groupId, userId);

  const group = await prisma.expenseGroup.findUniqueOrThrow({
    where: { id: groupId },
    select: {
      id: true,
      name: true,
      createdById: true,
      createdAt: true,
      members: {
        orderBy: { joinedAt: "asc" },
        select: { user: { select: { id: true, name: true, email: true } } },
      },
    },
  });

  const net = await loadNet(prisma, groupId);
  const memberIds = group.members.map((m) => m.user.id);
  const allIds = [...new Set([...memberIds, ...net.keys()])];

  const users = await prisma.user.findMany({
    where: { id: { in: allIds } },
    select: { id: true, name: true },
  });
  const nameOf = new Map(users.map((u) => [u.id, u.name]));
  const person = (id: string) => ({ userId: id, name: nameOf.get(id) ?? "Unknown" });

  const balances = allIds
    .filter((id) => memberIds.includes(id) || (net.get(id) ?? 0) !== 0)
    .map((id) => ({ ...person(id), net: fromPaise(net.get(id) ?? 0) }));

  const suggestions = suggestSettlements(net).map((t) => ({
    from: person(t.fromUserId),
    to: person(t.toUserId),
    amount: fromPaise(t.amountPaise),
  }));

  return {
    group: { id: group.id, name: group.name, createdById: group.createdById, createdAt: group.createdAt },
    members: group.members.map((m) => ({ userId: m.user.id, name: m.user.name, email: m.user.email })),
    balances,
    suggestions,
    myBalance: fromPaise(net.get(userId) ?? 0),
  };
}

export async function addMember(userId: string, groupId: string, identifier: string) {
  await requireMembership(prisma, groupId, userId);

  const target = await findRecipient(identifier);
  if (!target || target.status !== "ACTIVE") {
    throw new ApiError(404, "User not found");
  }

  try {
    await prisma.groupMember.create({ data: { groupId, userId: target.id } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ApiError(409, "This person is already in the group");
    }
    throw error;
  }
  return { userId: target.id, name: target.name };
}

export async function removeMember(requesterId: string, groupId: string, targetUserId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await lockGroup(tx, groupId);
    await requireMembership(tx, groupId, requesterId);

    const group = await tx.expenseGroup.findUniqueOrThrow({
      where: { id: groupId },
      select: { createdById: true },
    });

    const isSelf = requesterId === targetUserId;
    if (!isSelf && group.createdById !== requesterId) {
      throw new ApiError(403, "Only the group creator can remove other members");
    }
    if (targetUserId === group.createdById) {
      throw new ApiError(400, "The group creator cannot be removed or leave the group");
    }

    const member = await tx.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: targetUserId } },
      select: { id: true },
    });
    if (!member) {
      throw new ApiError(404, "Member not found");
    }

    const net = await loadNet(tx, groupId);
    if ((net.get(targetUserId) ?? 0) !== 0) {
      throw new ApiError(422, "Settle this member's balance before they leave the group");
    }

    await tx.groupMember.delete({ where: { id: member.id } });
  });
}

export async function addGroupExpense(userId: string, groupId: string, input: CreateGroupExpenseInput) {
  await requireMembership(prisma, groupId, userId);

  const memberRows = await prisma.groupMember.findMany({ where: { groupId }, select: { userId: true } });
  const memberSet = new Set(memberRows.map((m) => m.userId));

  const total = asApiError(() => toPaise(input.amount));

  // Kisne bhare: nahi bataya to bharne wala wahi hai jo add kar raha hai
  const payerInput = input.paidBy ?? [{ userId, amount: input.amount }];
  const payers: Share[] = asApiError(() =>
    payerInput.map((p) => ({ userId: p.userId, amountPaise: toPaise(p.amount) })),
  );
  if (new Set(payers.map((p) => p.userId)).size !== payers.length) {
    throw new ApiError(400, "A member cannot appear twice in paidBy");
  }
  if (payers.some((p) => !memberSet.has(p.userId))) {
    throw new ApiError(400, "Everyone who paid must be a member of this group");
  }
  const paidTotal = payers.reduce((t, p) => t + p.amountPaise, 0);
  if (paidTotal !== total) {
    throw new ApiError(400, `Paid amounts add up to ₹${fromPaise(paidTotal)} but the total is ₹${fromPaise(total)}`);
  }

  const splits: Share[] = asApiError(() => {
    if (input.splitType === "EQUAL") {
      return splitEqual(total, input.participants);
    }
    if (input.splitType === "EXACT") {
      return splitExact(
        total,
        input.splits.map((s) => ({ userId: s.userId, amountPaise: toPaise(s.amount) })),
      );
    }
    return splitByPercent(
      total,
      input.splits.map((s) => ({ userId: s.userId, percent: s.percent })),
    );
  });
  if (splits.some((s) => !memberSet.has(s.userId))) {
    throw new ApiError(400, "Everyone in the split must be a member of this group");
  }

  const expense = await prisma.groupExpense.create({
    data: {
      groupId,
      createdById: userId,
      description: input.description,
      totalAmount: paiseToDec(total),
      splitType: input.splitType,
      date: input.date,
      payers: { create: payers.map((p) => ({ userId: p.userId, amount: paiseToDec(p.amountPaise) })) },
      splits: { create: splits.map((s) => ({ userId: s.userId, amount: paiseToDec(s.amountPaise) })) },
    },
    select: expenseSelect,
  });
  return shapeExpense(expense);
}

export async function listGroupExpenses(userId: string, groupId: string, page: number, limit: number) {
  await requireMembership(prisma, groupId, userId);

  const where = { groupId };
  const [total, rows] = await Promise.all([
    prisma.groupExpense.count({ where }),
    prisma.groupExpense.findMany({
      where,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
      select: expenseSelect,
    }),
  ]);
  return { items: rows.map(shapeExpense), pagination: pagination(page, limit, total) };
}

export async function deleteGroupExpense(userId: string, groupId: string, expenseId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await lockGroup(tx, groupId);
    await requireMembership(tx, groupId, userId);

    const expense = await tx.groupExpense.findFirst({
      where: { id: expenseId, groupId },
      select: { createdById: true, group: { select: { createdById: true } } },
    });
    if (!expense) {
      throw new ApiError(404, "Expense not found");
    }
    if (expense.createdById !== userId && expense.group.createdById !== userId) {
      throw new ApiError(403, "Only the person who added this expense or the group creator can delete it");
    }
    if ((await tx.settlement.count({ where: { groupId } })) > 0) {
      throw new ApiError(422, "Expenses cannot be deleted after settlements have been recorded");
    }

    await tx.groupExpense.delete({ where: { id: expenseId } });
  });
}

const settlementSelect = {
  id: true,
  amount: true,
  note: true,
  createdAt: true,
  from: { select: { id: true, name: true } },
  to: { select: { id: true, name: true } },
} satisfies Prisma.SettlementSelect;

export async function createSettlement(requesterId: string, groupId: string, input: SettlementInput) {
  return prisma.$transaction(async (tx) => {
    await lockGroup(tx, groupId);
    await requireMembership(tx, groupId, requesterId);

    if (input.fromUserId === input.toUserId) {
      throw new ApiError(400, "You cannot settle with yourself");
    }
    if (requesterId !== input.fromUserId && requesterId !== input.toUserId) {
      throw new ApiError(403, "You can only record settlements you are part of");
    }

    const bothMembers = await tx.groupMember.count({
      where: { groupId, userId: { in: [input.fromUserId, input.toUserId] } },
    });
    if (bothMembers !== 2) {
      throw new ApiError(400, "Both people must be members of this group");
    }

    const amount = asApiError(() => toPaise(input.amount));
    const net = await loadNet(tx, groupId);
    const owes = -(net.get(input.fromUserId) ?? 0);
    const due = net.get(input.toUserId) ?? 0;

    if (owes <= 0) {
      throw new ApiError(422, "That member does not owe anything in this group");
    }
    if (due <= 0) {
      throw new ApiError(422, "That member is not owed anything in this group");
    }
    if (amount > owes || amount > due) {
      throw new ApiError(422, `Amount is more than what is owed. Maximum is ₹${fromPaise(Math.min(owes, due))}`);
    }

    return tx.settlement.create({
      data: {
        groupId,
        fromUserId: input.fromUserId,
        toUserId: input.toUserId,
        amount: paiseToDec(amount),
        note: input.note || undefined,
      },
      select: settlementSelect,
    });
  });
}

export async function listSettlements(userId: string, groupId: string, page: number, limit: number) {
  await requireMembership(prisma, groupId, userId);

  const where = { groupId };
  const [total, items] = await Promise.all([
    prisma.settlement.count({ where }),
    prisma.settlement.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
      select: settlementSelect,
    }),
  ]);
  return { items, pagination: pagination(page, limit, total) };
}
