import "server-only";

import { absolute } from "@/features/email/templates";
import { db } from "@/lib/db";

import { activeProvider } from "./provider";
import type { PaymentProvider } from "./types";

export type StartResult = { ok: true; url: string; processor: PaymentProvider["id"] } | { ok: false; error: string };

/** Opens a payment session for an order that's still waiting, and records the attempt. */
export async function startPayment(orderId: string): Promise<StartResult> {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order || order.status !== "PENDING_PAYMENT") return { ok: false, error: "This order isn’t waiting for payment." };

  const provider = activeProvider(order.currency);
  if (!provider) return { ok: false, error: "Payments aren’t switched on yet. Your pieces are held; we’ll be in touch." };

  try {
    const session = await provider.createSession({
      orderCode: order.code,
      amount: order.total,
      currency: order.currency,
      email: order.email,
      successUrl: absolute(`/order/${order.code}?paid=1`),
      cancelUrl: absolute(`/order/${order.code}`),
    });
    await db.payment.create({
      data: { orderId: order.id, provider: provider.id, providerRef: session.ref, amount: order.total, currency: order.currency },
    });
    return { ok: true, url: session.url, processor: provider.id };
  } catch (e) {
    console.error("[payments] could not open a session", e);
    return { ok: false, error: "We couldn’t open the payment page. Your pieces are still held — try again in a moment." };
  }
}
