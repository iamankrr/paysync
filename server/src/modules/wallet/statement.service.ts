import { Prisma, TransactionStatus, TransactionType } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/ApiError";
import { methodLabel } from "./history.service";

export const STATEMENT_MAX_ROWS = 5000;
export const STATEMENT_MAX_DAYS = 366;

export interface StatementQuery {
  from: string; // YYYY-MM-DD (IST)
  to: string; // YYYY-MM-DD (IST), included
  type?: TransactionType;
  status?: TransactionStatus;
  direction?: "DEBIT" | "CREDIT";
}

const DAY_MS = 24 * 60 * 60 * 1000;

// Spreadsheet formula injection se bachao: =, +, -, @ se shuru hone wale text ke aage ' lagao
function textCell(value: string | null | undefined): string {
  let v = (value ?? "").replace(/[\r\n]+/g, " ");
  if (/^[=+\-@\t]/.test(v)) v = `'${v}`;
  return `"${v.replace(/"/g, '""')}"`;
}

function istStamp(d: Date): string {
  return d.toLocaleString("sv-SE", { timeZone: "Asia/Kolkata" });
}

export async function buildStatementCsv(userId: string, q: StatementQuery): Promise<string> {
  const start = new Date(`${q.from}T00:00:00+05:30`);
  const endExclusive = new Date(new Date(`${q.to}T00:00:00+05:30`).getTime() + DAY_MS);
  if (Number.isNaN(start.getTime()) || Number.isNaN(endExclusive.getTime()) || endExclusive <= start) {
    throw new ApiError(400, "Invalid date range");
  }
  if ((endExclusive.getTime() - start.getTime()) / DAY_MS > STATEMENT_MAX_DAYS) {
    throw new ApiError(400, `Date range can be at most ${STATEMENT_MAX_DAYS} days`);
  }

  const wallet = await prisma.wallet.findUnique({ where: { userId }, select: { id: true } });
  if (!wallet) throw new ApiError(404, "Wallet not found");

  const side: Prisma.TransactionWhereInput =
    q.direction === "DEBIT"
      ? { senderWalletId: wallet.id }
      : q.direction === "CREDIT"
        ? { receiverWalletId: wallet.id }
        : { OR: [{ senderWalletId: wallet.id }, { receiverWalletId: wallet.id }] };

  const where: Prisma.TransactionWhereInput = {
    ...side,
    createdAt: { gte: start, lt: endExclusive },
    ...(q.type ? { type: q.type } : {}),
    ...(q.status ? { status: q.status } : {}),
  };

  const rows = await prisma.transaction.findMany({
    where,
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    take: STATEMENT_MAX_ROWS + 1,
    select: {
      id: true,
      type: true,
      status: true,
      amount: true,
      note: true,
      createdAt: true,
      senderWalletId: true,
      senderWallet: { select: { user: { select: { name: true } } } },
      receiverWallet: { select: { user: { select: { name: true } } } },
    },
  });
  const truncated = rows.length > STATEMENT_MAX_ROWS;
  const items = truncated ? rows.slice(0, STATEMENT_MAX_ROWS) : rows;
  const ids = items.map((r) => r.id);

  const [ledger, orders] = await Promise.all([
    prisma.ledgerEntry.findMany({
      where: { walletId: wallet.id, transactionId: { in: ids } },
      select: { transactionId: true, balanceAfter: true },
    }),
    prisma.paymentOrder.findMany({
      where: { OR: [{ transactionId: { in: ids } }, { sendTransactionId: { in: ids } }] },
      select: { transactionId: true, sendTransactionId: true, razorpayPaymentId: true },
    }),
  ]);
  const balanceByTxn = new Map(ledger.map((l) => [l.transactionId, l.balanceAfter]));
  const gatewayByTxn = new Map<string, string | null>();
  for (const o of orders) {
    if (o.transactionId) gatewayByTxn.set(o.transactionId, o.razorpayPaymentId);
    if (o.sendTransactionId) gatewayByTxn.set(o.sendTransactionId, o.razorpayPaymentId);
  }

  const header = [
    "Date (IST)",
    "Transaction ID",
    "Type",
    "Direction",
    "Counterparty",
    "Payment method",
    "Status",
    "Amount (INR)",
    "Balance after (INR)",
    "Note",
    "Gateway payment ID",
  ];
  const lines = [header.map((h) => `"${h}"`).join(",")];

  let credits = new Prisma.Decimal(0);
  let debits = new Prisma.Decimal(0);
  for (const t of items) {
    const isDebit = t.senderWalletId === wallet.id;
    const other = isDebit ? t.receiverWallet.user?.name : t.senderWallet.user?.name;
    const viaGateway = gatewayByTxn.has(t.id) && (t.type !== "TRANSFER" || isDebit);
    if (t.status === "COMPLETED") {
      if (isDebit) debits = debits.plus(t.amount);
      else credits = credits.plus(t.amount);
    }
    const signed = isDebit ? t.amount.negated() : t.amount;
    lines.push(
      [
        textCell(istStamp(t.createdAt)),
        textCell(t.id),
        textCell(t.type),
        textCell(isDebit ? "DEBIT" : "CREDIT"),
        textCell(other ?? "PaySync"),
        textCell(methodLabel(t.type, viaGateway)),
        textCell(t.status),
        signed.toFixed(2),
        balanceByTxn.get(t.id)?.toFixed(2) ?? "",
        textCell(t.note),
        textCell(gatewayByTxn.get(t.id) ?? ""),
      ].join(","),
    );
  }

  lines.push("");
  lines.push(`${textCell("Period")},${textCell(`${q.from} to ${q.to}`)}`);
  lines.push(`${textCell("Total credits (completed)")},${credits.toFixed(2)}`);
  lines.push(`${textCell("Total debits (completed)")},${debits.toFixed(2)}`);
  lines.push(`${textCell("Rows")},${items.length}`);
  if (truncated) lines.push(textCell(`Only the first ${STATEMENT_MAX_ROWS} rows are shown. Narrow the date range.`));
  lines.push(textCell("Demo wallet. Test-mode payments only. Not a bank statement."));

  // BOM: Excel ko UTF-8 (₹ / Hindi naam) sahi dikhane ke liye
  return "﻿" + lines.join("\r\n") + "\r\n";
}
