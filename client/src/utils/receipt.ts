import type { TransactionItem } from "../types/wallet";

const TYPE_LABEL: Record<TransactionItem["type"], string> = {
  TOPUP: "Add money",
  TRANSFER: "Transfer",
  REFUND: "Refund",
  WITHDRAWAL: "Withdrawal",
};

// jsPDF's built-in fonts only know basic Latin, so anything else is replaced to keep the PDF readable
const safe = (v: string) => v.replace(/[^\x20-\x7E]/g, " ").replace(/\s+/g, " ").trim();

export function statusLabel(s: TransactionItem["status"]): string {
  return s === "COMPLETED" ? "Successful" : s === "PENDING" ? "Pending" : "Failed";
}

export function typeLabel(t: TransactionItem["type"]): string {
  return TYPE_LABEL[t];
}

// jsPDF is loaded only when someone actually downloads a receipt, so it never slows the first page load
export async function downloadReceipt(txn: TransactionItem, issuedTo: string): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const M = 48;

  doc.setFillColor(20, 44, 142);
  doc.rect(0, 0, W, 96, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(24);
  doc.text("PaySync", M, 52);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text("Payment receipt (demo project)", M, 74);

  const amount = "INR " + Number(txn.amount).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(30);
  doc.text(amount, M, 156);
  doc.setFontSize(12);
  const ok = txn.status === "COMPLETED";
  doc.setTextColor(ok ? 5 : 185, ok ? 150 : 28, ok ? 105 : 28);
  doc.text(statusLabel(txn.status).toUpperCase(), M, 178);

  const isCredit = txn.direction === "CREDIT";
  const when = safe(new Date(txn.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }));
  const rows: [string, string][] = [
    ["Transaction ID", txn.id],
    ["Date and time", when],
    ["Type", TYPE_LABEL[txn.type]],
    [isCredit ? "From" : "To", safe(txn.counterparty)],
    ["Payment method", safe(txn.paymentMethod)],
  ];
  if (txn.gatewayPaymentId) rows.push(["Gateway payment ID", txn.gatewayPaymentId]);
  if (txn.note) rows.push(["Note", safe(txn.note.replace(/^Simulated/, "Demo"))]);
  rows.push(["Issued to", safe(issuedTo)]);

  let y = 224;
  doc.setDrawColor(226, 232, 240);
  for (const [label, value] of rows) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(label, M, y);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    const lines = doc.splitTextToSize(value, W - M * 2 - 150) as string[];
    doc.text(lines, M + 150, y);
    y += Math.max(1, lines.length) * 15 + 10;
    doc.line(M, y - 12, W - M, y - 12);
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "PaySync is a portfolio project. Payments run in test mode and no real money moves. This is not a legal or tax document.",
    M,
    y + 24,
    { maxWidth: W - M * 2 },
  );

  doc.save(`PaySync-receipt-${txn.id.slice(0, 8)}.pdf`);
}
