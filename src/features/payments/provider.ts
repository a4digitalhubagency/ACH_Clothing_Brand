import "server-only";

import { env } from "@/lib/env";
import { CURRENCIES, type Currency } from "@/lib/money";

import { bachsProvider } from "./bachs-provider";
import { stripeProvider } from "./stripe-provider";
import { testProvider } from "./test-provider";
import type { PaymentProvider } from "./types";

/** The store's main provider, or null when payments aren't switched on. */
function mainProvider(): PaymentProvider | null {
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

/** Bachs takes naira (Nigerian cards and bank transfer) once both its keys are in. */
function nairaProvider(): PaymentProvider | null {
  if (mainProvider()?.id !== "stripe") return null;
  return env.BACHS_SECRET_KEY && env.BACHS_WEBHOOK_SECRET ? bachsProvider : null;
}

/** The provider an order in this currency pays through. */
export function activeProvider(currency?: Currency): PaymentProvider | null {
  return (currency === "NGN" && nairaProvider()) || mainProvider();
}

/** The processor each currency pays through, for checkout to name before Pay. */
export function processorsByCurrency(): Partial<Record<Currency, PaymentProvider["id"]>> {
  return Object.fromEntries(CURRENCIES.flatMap((c) => {
    const p = activeProvider(c);
    return p ? [[c, p.id]] : [];
  }));
}

/** A provider by id, for webhooks; only ones checkout can use are accepted. */
export function providerFor(id: string): PaymentProvider | null {
  return [mainProvider(), nairaProvider()].find((p) => p?.id === id) ?? null;
}
