import type { Currency } from "@/lib/money";

/** What checkout asks a provider for: a hosted page to send the buyer to. */
export type SessionInput = {
  orderCode: string;
  amount: number; // minor units
  currency: Currency;
  email: string;
  successUrl: string;
  cancelUrl: string;
};

/** A verified webhook, reduced to the facts fulfilment needs. */
export type PaymentEvent = {
  /** The provider's event id: the idempotency key. */
  id: string;
  type: "payment.succeeded" | "payment.failed" | "payment.expired";
  /** The session/charge this is about, as returned by createSession. */
  ref: string;
  amount: number;
  currency: Currency;
};

export interface PaymentProvider {
  readonly id: "test" | "bachs";
  createSession(input: SessionInput): Promise<{ ref: string; url: string }>;
  /** Returns the event if the signature is good, otherwise null. Never trusts an unsigned body. */
  verifyWebhook(rawBody: string, headers: Headers): PaymentEvent | null;
}
