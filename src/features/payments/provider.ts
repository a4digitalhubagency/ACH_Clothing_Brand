import "server-only";

import { env } from "@/lib/env";

import { testProvider } from "./test-provider";
import type { PaymentProvider } from "./types";

/** The provider checkout uses now, or null when payments aren't switched on. */
export function activeProvider(): PaymentProvider | null {
  const id = env.PAYMENT_PROVIDER ?? (env.NODE_ENV === "production" ? undefined : "test");
  if (id === "test") return testProvider;
  // "bachs": the adapter lands with the sandbox keys.
  return null;
}

/** A provider by id, for webhooks; only the active one is accepted. */
export function providerFor(id: string): PaymentProvider | null {
  const p = activeProvider();
  return p && p.id === id ? p : null;
}
