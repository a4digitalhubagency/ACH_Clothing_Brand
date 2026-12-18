import "server-only";

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

import { env } from "@/lib/env";

import type { PaymentEvent, PaymentProvider } from "./types";

// A stand-in for a hosted checkout, signed the way Stripe signs (HMAC-SHA256
// over "timestamp.body", five-minute tolerance), so the webhook path is the
// same code the real provider will hit.

const SECRET = () => env.TEST_PAYMENTS_SECRET ?? "ach-test-payments-local-only";
const TOLERANCE_S = 300;

export function signTestEvent(body: string, at = Math.floor(Date.now() / 1000)) {
  const sig = createHmac("sha256", SECRET()).update(`${at}.${body}`).digest("hex");
  return { "x-test-timestamp": String(at), "x-test-signature": sig };
}

export const testProvider: PaymentProvider = {
  id: "test",

  async createSession() {
    const ref = `test_${randomBytes(12).toString("hex")}`;
    return { ref, url: `/pay/test/${ref}` };
  },

  verifyWebhook(rawBody, headers) {
    const at = Number(headers.get("x-test-timestamp"));
    const sig = headers.get("x-test-signature") ?? "";
    if (!Number.isFinite(at) || Math.abs(Date.now() / 1000 - at) > TOLERANCE_S) return null;
    const want = Buffer.from(createHmac("sha256", SECRET()).update(`${at}.${rawBody}`).digest("hex"));
    const got = Buffer.from(sig);
    if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
    try {
      return JSON.parse(rawBody) as PaymentEvent;
    } catch {
      return null;
    }
  },
};
