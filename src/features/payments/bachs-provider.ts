import "server-only";

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

import { HOLD_MINUTES } from "@/features/orders/holds";
import { env } from "@/lib/env";
import { CURRENCIES, type Currency } from "@/lib/money";

import type { PaymentEvent, PaymentProvider } from "./types";

// Bachs hosted checkout (https://docs.bachs.io).
//   - POST /v1/checkout-sessions opens a hosted page; amounts are decimal
//     strings in MAJOR units ("2500.00"), never minor units.
//   - Webhooks are HMAC-SHA256 (hex) over "{timestamp}.{raw body}", sent as
//     X-Bachs-Signature-V2: t=…,v1=… (several v1 during secret rotation), or
//     the older X-Bachs-Timestamp + X-Bachs-Signature pair.
//   - Fulfil on collection.succeeded only. collection.failed leaves the
//     checkout open for another try, so it never cancels the order.

const TOLERANCE_S = 300;

/** Sandbox keys talk to the sandbox, live keys to live: the key decides. */
function baseUrl(key: string) {
  if (env.BACHS_API_BASE_URL) return env.BACHS_API_BASE_URL.replace(/\/$/, "");
  return key.startsWith("sk_live_") ? "https://api.bachs.io" : "https://sandbox-api.bachs.io";
}

const toMajor = (minor: number) => (minor / 100).toFixed(2);

/** "2500.00" or 2500 → 250000. Null for anything that isn't a plain amount. */
function toMinor(major: unknown): number | null {
  const s = typeof major === "number" ? major.toFixed(2) : typeof major === "string" ? major.trim() : "";
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [whole, frac = ""] = s.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}

function sign(secret: string, at: string, body: string) {
  return createHmac("sha256", secret).update(`${at}.${body}`).digest("hex");
}

function same(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** The timestamp and candidate signatures, from the V2 header or the older pair. */
function readSignature(headers: Headers): { at: string; sigs: string[] } | null {
  const v2 = headers.get("x-bachs-signature-v2");
  if (v2) {
    let at = "";
    const sigs: string[] = [];
    for (const part of v2.split(",")) {
      const [k, ...rest] = part.trim().split("=");
      const v = rest.join("=");
      if (k === "t") at = v;
      else if (k === "v1" && v) sigs.push(v);
    }
    return at && sigs.length ? { at, sigs } : null;
  }
  const at = headers.get("x-bachs-timestamp");
  const sig = headers.get("x-bachs-signature");
  return at && sig ? { at, sigs: [sig] } : null;
}

type Envelope = { id?: string; type?: string; data?: Record<string, unknown> };

const TYPES: Record<string, PaymentEvent["type"]> = {
  "collection.succeeded": "payment.succeeded",
  "collection.failed": "payment.failed",
  "checkout.expired": "payment.expired",
};

export const bachsProvider: PaymentProvider = {
  id: "bachs",

  async createSession(input) {
    const key = env.BACHS_SECRET_KEY;
    if (!key) throw new Error("BACHS_SECRET_KEY is not set");

    // Bachs wants a unique reference per session, and a buyer can retry an
    // order, so each attempt gets its own suffix. It doubles as the
    // idempotency key: a resent request can't open a second session.
    const reference = `${input.orderCode}-${randomBytes(3).toString("hex")}`;

    const res = await fetch(`${baseUrl(key)}/v1/checkout-sessions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        Accept: "application/json",
        "Idempotency-Key": reference,
      },
      body: JSON.stringify({
        pricing: { currency: input.currency, amount: toMajor(input.amount), price_type: "fixed" },
        customer: { email: input.email },
        success_url: input.successUrl,
        cancel_url: input.cancelUrl,
        reference,
        metadata: { order_code: input.orderCode },
        // The page closes when our stock hold does.
        expires_in_minutes: HOLD_MINUTES,
      }),
      signal: AbortSignal.timeout(15_000),
    });

    const body = (await res.json().catch(() => null)) as { checkout_id?: string; checkout_url?: string } | null;
    if (!res.ok || !body?.checkout_id || !body.checkout_url) {
      throw new Error(`Bachs checkout-sessions ${res.status}: ${JSON.stringify(body).slice(0, 300)}`);
    }
    return { ref: body.checkout_id, url: body.checkout_url };
  },

  verifyWebhook(rawBody, headers) {
    const secret = env.BACHS_WEBHOOK_SECRET;
    const got = readSignature(headers);
    if (!secret || !got) return null;

    const at = Number(got.at);
    if (!Number.isFinite(at) || Math.abs(Date.now() / 1000 - at) > TOLERANCE_S) return null;
    const want = sign(secret, got.at, rawBody);
    if (!got.sigs.some((s) => same(s, want))) return null;

    let event: Envelope;
    try {
      event = JSON.parse(rawBody) as Envelope;
    } catch {
      return null;
    }

    // Signed and genuine, just not one we act on (checkout.completed,
    // refunds, disputes...): acknowledge it so Bachs stops retrying.
    const type = event.type ? TYPES[event.type] : undefined;
    if (!type) return "ignore";

    const d = event.data ?? {};
    const ref = typeof d.checkout_id === "string" ? d.checkout_id : null;
    const amount = toMinor(d.amount);
    const currency = String(d.currency ?? "").toUpperCase();
    if (!event.id || !ref || amount === null) return null;

    return {
      id: event.id,
      type,
      ref,
      amount,
      // Anything we don't sell in fails the amount check in process.ts and
      // is flagged to the admin rather than marked paid.
      currency: (CURRENCIES as readonly string[]).includes(currency) ? (currency as Currency) : ("XXX" as Currency),
    };
  },
};
