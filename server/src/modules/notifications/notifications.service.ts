import { NotificationType, Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/ApiError";
import { emitToUser } from "./socket";

const notificationSelect = {
  id: true,
  type: true,
  title: true,
  body: true,
  link: true,
  readAt: true,
  createdAt: true,
} satisfies Prisma.NotificationSelect;

export interface NotifyInput {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  link?: string;
}

/**
 * Best-effort: paisa move hone ke BAAD call karo. Yahan error aaye to sirf log hota hai,
 * payment kabhi fail nahi hota. DB mein save hota hai, phir live push.
 */
export async function notifyUser(input: NotifyInput): Promise<void> {
  try {
    // User ki preference: band ki hui type ki notification save/push nahi hoti (SECURITY_ALERT hamesha jati hai)
    if (input.type !== "SECURITY_ALERT") {
      const prefs = await prisma.user.findUnique({
        where: { id: input.userId },
        select: { notifyMoney: true, notifyRequests: true },
      });
      if (prefs) {
        if (input.type === "MONEY_RECEIVED" && !prefs.notifyMoney) return;
        if (input.type.startsWith("PAYMENT_REQUEST_") && !prefs.notifyRequests) return;
      }
    }
    const n = await prisma.notification.create({ data: input, select: notificationSelect });
    emitToUser(input.userId, "notification:new", n);
  } catch (err) {
    console.error("notifyUser failed:", err);
  }
}

export const rupees = (v: Prisma.Decimal | number | string) => `₹${Number(v).toFixed(2)}`;

export async function notifyMoneyReceived(receiverId: string, senderId: string, amount: Prisma.Decimal, note?: string | null) {
  const sender = await prisma.user.findUnique({ where: { id: senderId }, select: { name: true } });
  await notifyUser({
    userId: receiverId,
    type: "MONEY_RECEIVED",
    title: "Money received",
    body: `${sender?.name ?? "Someone"} sent you ${rupees(amount)}${note ? ` · ${note}` : ""}`,
    link: "/transactions",
  });
}

export async function listNotifications(userId: string, limit: number) {
  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: notificationSelect,
    }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ]);
  return { notifications, unreadCount };
}

export async function markRead(userId: string, id: string) {
  // userId filter: doosre ki notification touch nahi hoti
  const r = await prisma.notification.updateMany({ where: { id, userId, readAt: null }, data: { readAt: new Date() } });
  if (r.count === 0) {
    const exists = await prisma.notification.findFirst({ where: { id, userId }, select: { id: true } });
    if (!exists) throw new ApiError(404, "Notification not found");
  }
  return prisma.notification.count({ where: { userId, readAt: null } });
}

export async function markAllRead(userId: string) {
  await prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
  return 0;
}
