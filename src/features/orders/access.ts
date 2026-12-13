import "server-only";

import { cookies } from "next/headers";

import { getCustomer } from "@/features/account/auth";
import { db } from "@/lib/db";

import { orderCookie, tokenMatches } from "./tokens";

const orderView = {
  lines: { orderBy: { id: "asc" }, include: { variant: { select: { product: { select: { slug: true } } } } } },
  events: { orderBy: { createdAt: "asc" } },
  reservations: { select: { expiresAt: true }, take: 1 },
} as const;

/**
 * The order behind a code, for the browser that placed it or the account it
 * belongs to. Anyone else gets `locked`: the code exists, but no names, address or items.
 */
export async function getOrderForViewer(code: string) {
  const order = await db.order.findUnique({ where: { code }, include: orderView });
  if (!order) return { state: "missing" as const };

  const jar = await cookies();
  const secret = jar.get(orderCookie(code).name)?.value;
  const allowed =
    tokenMatches(secret, order.accessTokenHash) ||
    (order.linkTokenHash != null && tokenMatches(secret, order.linkTokenHash)) ||
    (order.userId != null && (await getCustomer())?.id === order.userId);
  if (!allowed) return { state: "locked" as const };

  return { state: "open" as const, order };
}

export type ViewerOrder = Extract<Awaited<ReturnType<typeof getOrderForViewer>>, { state: "open" }>["order"];
