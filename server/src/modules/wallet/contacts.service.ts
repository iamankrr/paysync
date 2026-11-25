import { prisma } from "../../config/prisma";

export interface RecentContact {
  name: string;
  /** Email of someone you have already paid. Used to prefill the Send Money form. */
  identifier: string;
}

// People the caller has already paid, newest first, no repeats. Nobody else's contacts are ever read.
export async function getRecentContacts(userId: string, limit = 6): Promise<RecentContact[]> {
  const rows = await prisma.transaction.findMany({
    where: { type: "TRANSFER", status: "COMPLETED", senderWallet: { userId } },
    orderBy: { createdAt: "desc" },
    take: 60,
    select: {
      receiverWallet: {
        select: { user: { select: { id: true, name: true, email: true, status: true } } },
      },
    },
  });

  const seen = new Set<string>();
  const contacts: RecentContact[] = [];
  for (const row of rows) {
    const user = row.receiverWallet.user;
    if (!user || user.id === userId || user.status !== "ACTIVE" || seen.has(user.id)) continue;
    seen.add(user.id);
    contacts.push({ name: user.name, identifier: user.email });
    if (contacts.length >= limit) break;
  }
  return contacts;
}
