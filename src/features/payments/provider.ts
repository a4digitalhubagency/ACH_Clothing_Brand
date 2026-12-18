import "server-only";

import { env } from "@/lib/env";

import { stripeProvider } from "./stripe-provider";
import { testProvider } from "./test-provider";
import type { PaymentProvider } from "./types";

/** The provider checkout uses now, or null when payments aren't switched on. */
export function activeProvider(): PaymentProvider | null {
  const id = env.PAYMENT_PROVIDER ?? (env.NODE_ENV === "production" ? undefined : "test");
  if (id === "test") {
    // Never on the live store: "paying" there marks orders paid with no money taken.
    if (process.env.VERCEL_ENV === "production") return null;
    // Deployed previews must set their own secret; the dev default is public.
    if (env.NODE_ENV === "production" && !env.TEST_PAYMENTS_SECRET) return null;
    return testProvider;
  }
  if (id === "stripe") {
    // Both keys or nothing: without the webhook secret no payment could ever be confirmed.
    return env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET ? stripeProvider : null;
  }
  return null;
}

/** A provider by id, for webhooks; only the active one is accepted. */
export function providerFor(id: string): PaymentProvider | null {
  const p = activeProvider();
  return p && p.id === id ? p : null;
}
