import "server-only";

import type { Prisma } from "@/generated/prisma/client";

import { processPaymentEvent } from "./process";
import { providerFor } from "./provider";

/** Verify, then apply. Shared by the HTTP route and the test checkout page. */
export async function handleWebhook(providerId: string, rawBody: string, headers: Headers) {
  const provider = providerFor(providerId);
  if (!provider) return { status: 404, body: { error: "unknown provider" } } as const;

  const event = provider.verifyWebhook(rawBody, headers);
  if (!event) return { status: 400, body: { error: "bad signature" } } as const;
  if (event === "ignore") return { status: 200, body: { result: "ignored" }, stockMoved: false } as const;

  try {
    const outcome = await processPaymentEvent(provider.id, event, JSON.parse(rawBody) as Prisma.InputJsonValue);
    return { status: 200, body: outcome, stockMoved: outcome.stockMoved ?? false } as const;
  } catch (e) {
    console.error("[webhook] failed", provider.id, event.id, e);
    return { status: 500, body: { error: "processing failed" } } as const;
  }
}
