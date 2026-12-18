import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { HOLD_MINUTES } from "@/features/orders/holds";
import { env } from "@/lib/env";
import { CURRENCIES, type Currency } from "@/lib/money";

import type { PaymentEvent, PaymentProvider } from "./types";

// Stripe Checkout (https://docs.stripe.com/api/checkout/sessions).
//   - POST /v1/checkout/sessions, form-encoded, opens a hosted page. Amounts
//     are minor units, as everywhere in this app.
//   - Webhooks are signed in the Stripe-Signature header: t=…,v1=… with
//     HMAC-SHA256 (hex) over "{t}.{raw body}" using the endpoint's whsec_
//     secret. Several v1 values appear while a secret is being rolled.
//   - Fulfil on checkout.session.completed when it is paid, or on
//     async_payment_succeeded for methods that settle later.

const api = () => `${(env.STRIPE_API_BASE_URL ?? "https://api.stripe.com").replace(/\/$/, "")}/v1`;
const TOLERANCE_S = 300;

/** Stripe's form encoding for nested params: a[b][c]=v. */
function form(params: Record<string, string | number | undefined>) {
  const body = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined) body.append(k, String(v));
  return body;
}

function same(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function readSignature(header: string | null): { at: string; sigs: string[] } | null {
  if (!header) return null;
  let at = "";
  const sigs: string[] = [];
  for (const part of header.split(",")) {
    const [k, ...rest] = part.trim().split("=");
    const v = rest.join("=");
    if (k === "t") at = v;
    else if (k === "v1" && v) sigs.push(v);
  }
  return at && sigs.length ? { at, sigs } : null;
}

type Session = { id?: string; payment_status?: string; amount_total?: number; currency?: string };
type Envelope = { id?: string; type?: string; data?: { object?: Session } };

/** Which event means what. completed only counts once the money is in. */
function classify(type: string | undefined, s: Session): PaymentEvent["type"] | null {
  if (type === "checkout.session.completed") return s.payment_status === "paid" || s.payment_status === "no_payment_required" ? "payment.succeeded" : null;
  if (type === "checkout.session.async_payment_succeeded") return "payment.succeeded";
  if (type === "checkout.session.async_payment_failed") return "payment.failed";
  if (type === "checkout.session.expired") return "payment.expired";
  return null;
}

export const stripeProvider: PaymentProvider = {
  id: "stripe",

  async createSession(input) {
    const key = env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY is not set");

    // Stripe's minimum is 30 minutes; a minute past our hold, so the page never
    // closes before the stock does. A payment in that last minute is handled
    // as a late payment in process.ts.
    const expiresAt = Math.floor(Date.now() / 1000) + Math.max(HOLD_MINUTES, 30) * 60 + 60;

    const res = await fetch(`${api()}/checkout/sessions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form({
        mode: "payment",
        // The total already includes shipping, discount and tax, so it goes
        // over as one line: Stripe charges exactly what checkout showed.
        "line_items[0][quantity]": 1,
        "line_items[0][price_data][currency]": input.currency.toLowerCase(),
        "line_items[0][price_data][unit_amount]": input.amount,
        "line_items[0][price_data][product_data][name]": `Upscale order ${input.orderCode}`,
        customer_email: input.email,
        client_reference_id: input.orderCode,
        "metadata[order_code]": input.orderCode,
        "payment_intent_data[description]": `Upscale order ${input.orderCode}`,
        "payment_intent_data[metadata][order_code]": input.orderCode,
        success_url: input.successUrl,
        cancel_url: input.cancelUrl,
        expires_at: expiresAt,
      }),
      signal: AbortSignal.timeout(15_000),
    });

    const body = (await res.json().catch(() => null)) as { id?: string; url?: string; error?: { message?: string } } | null;
    if (!res.ok || !body?.id || !body.url) {
      throw new Error(`Stripe checkout/sessions ${res.status}: ${body?.error?.message ?? JSON.stringify(body).slice(0, 300)}`);
    }
    return { ref: body.id, url: body.url };
  },

  verifyWebhook(rawBody, headers) {
    const secret = env.STRIPE_WEBHOOK_SECRET;
    const got = readSignature(headers.get("stripe-signature"));
    if (!secret || !got) return null;

    const at = Number(got.at);
    if (!Number.isFinite(at) || Math.abs(Date.now() / 1000 - at) > TOLERANCE_S) return null;
    const want = createHmac("sha256", secret).update(`${got.at}.${rawBody}`).digest("hex");
    if (!got.sigs.some((s) => same(s, want))) return null;

    let event: Envelope;
    try {
      event = JSON.parse(rawBody) as Envelope;
    } catch {
      return null;
    }

    // Signed and genuine, but not one fulfilment acts on (charges, refunds,
    // an unpaid completion...): acknowledge it so Stripe stops retrying.
    const s = event.data?.object ?? {};
    const type = classify(event.type, s);
    if (!type) return "ignore";
    if (!event.id || !s.id || typeof s.amount_total !== "number") return null;

    const currency = String(s.currency ?? "").toUpperCase();
    return {
      id: event.id,
      type,
      ref: s.id,
      amount: s.amount_total,
      // Anything we don't sell in fails the amount check in process.ts and
      // is flagged to the admin rather than marked paid.
      currency: (CURRENCIES as readonly string[]).includes(currency) ? (currency as Currency) : ("XXX" as Currency),
    };
  },
};
