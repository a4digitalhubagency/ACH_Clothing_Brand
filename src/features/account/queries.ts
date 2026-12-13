import "server-only";

import { db } from "@/lib/db";

export async function getAccount(userId: string) {
  return db.user.findUnique({
    where: { id: userId },
    select: {
      email: true,
      addresses: { orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] },
      orders: {
        where: { status: { not: "PENDING_PAYMENT" } },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          code: true,
          status: true,
          currency: true,
          total: true,
          createdAt: true,
          lines: { select: { name: true, quantity: true, imageUrl: true } },
        },
      },
    },
  });
}

export async function getAddress(userId: string, id: string) {
  return db.address.findFirst({ where: { id, userId } });
}

/** What checkout needs to prefill for a signed-in customer. */
export async function getCheckoutAccount(userId: string) {
  return db.user.findUnique({
    where: { id: userId },
    select: { email: true, addresses: { orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] } },
  });
}
