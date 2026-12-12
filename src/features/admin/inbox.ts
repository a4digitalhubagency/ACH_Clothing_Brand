import "server-only";

import { db } from "@/lib/db";

/** Waiting messages first (newest at the top), then the last few that are done. */
export async function getInbox() {
  const [open, done, subscribers] = await Promise.all([
    db.contactMessage.findMany({ where: { handledAt: null }, orderBy: { createdAt: "desc" }, take: 100 }),
    db.contactMessage.findMany({ where: { handledAt: { not: null } }, orderBy: { handledAt: "desc" }, take: 20 }),
    db.newsletterSubscriber.count({ where: { unsubscribedAt: null } }),
  ]);
  return { open, done, subscribers };
}

/** The message, plus this person's orders: the context a good reply needs. */
export async function getMessage(id: string) {
  const message = await db.contactMessage.findUnique({ where: { id } });
  if (!message) return null;
  const orders = await db.order.findMany({
    where: { email: { equals: message.email, mode: "insensitive" }, status: { not: "PENDING_PAYMENT" } },
    select: { code: true, status: true, total: true, currency: true, createdAt: true, lines: { select: { name: true, imageUrl: true, quantity: true } } },
    orderBy: { createdAt: "desc" },
    take: 5,
  });
  return { message, orders };
}

export async function openMessageCount() {
  return db.contactMessage.count({ where: { handledAt: null } });
}
