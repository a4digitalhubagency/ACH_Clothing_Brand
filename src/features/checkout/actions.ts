"use server";

import { revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";

import { Prisma } from "@/generated/prisma/client";
import { getCustomer } from "@/features/account/auth";
import { CATALOG_TAG } from "@/features/catalog/repo";
import { HOLD_MINUTES, releaseExpiredHolds } from "@/features/orders/holds";
import type { ProcessorId } from "@/features/payments/processors";
import { startPayment } from "@/features/payments/start";
import { newAccessToken, newOrderCode, orderCookie } from "@/features/orders/tokens";
import { clientIpHash } from "@/lib/client-ip";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { CURRENCIES } from "@/lib/money";
import { findProvince, salesTax } from "@/lib/tax";

// Checkout trusts the bag for one thing only: which SKUs, how many. Prices,
// stock, shipping and the discount are all read again here, inside one
// transaction, so a stale tab or an edited request can't set its own terms.

const text = (msg: string, max = 120) => z.string().trim().min(1, msg).max(max);
const optional = (max = 120) => z.string().trim().max(max).optional().transform((v) => v || undefined);

const Input = z.object({
  email: z.email("That email doesn't look right.").max(200),
  phone: z.string().trim().min(6, "Enter a phone number the courier can call.").max(30),
  firstName: text("Enter your first name.", 60),
  lastName: text("Enter your last name.", 60),
  address1: text("Enter your street address.", 160),
  address2: optional(160),
  city: text("Enter your city.", 80),
  region: text("Enter your state, province or region.", 80),
  postal: optional(20),
  country: z.string().length(2, "Choose a country."),
  rateId: z.string().min(1, "Choose a delivery option."),
  currency: z.enum(CURRENCIES),
  promo: optional(40),
  marketing: z.boolean().default(false),
  saveAddress: z.boolean().default(false),
  lines: z
    .array(z.object({ sku: z.string().min(1).max(64), qty: z.number().int().min(1).max(5) }))
    .min(1, "Your bag is empty.")
    .max(30),
});

export type CheckoutInput = z.input<typeof Input>;

export type Shortage = { sku: string; available: number };

export type PlaceOrderResult =
  | { ok: true; code: string; payUrl?: string; processor?: ProcessorId }
  | { ok: false; error: string; fields?: Record<string, string>; shortages?: Shortage[] };

/** A reason to stop that the buyer can act on. Anything else is our fault. */
class CheckoutStop extends Error {
  constructor(
    message: string,
    readonly extra: { fields?: Record<string, string>; shortages?: Shortage[] } = {},
  ) {
    super(message);
  }
}

export async function placeOrder(raw: CheckoutInput): Promise<PlaceOrderResult> {
  const parsed = Input.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) {
      const k = String(i.path[0] ?? "form");
      fields[k] ??= i.message;
    }
    return { ok: false, error: "Check the highlighted fields.", fields };
  }
  const input = parsed.data;
  // Canadian orders are taxed by province, so it has to be one we know.
  if (input.country === "CA") {
    const province = findProvince(input.region);
    if (!province) return { ok: false, error: "Check the highlighted fields.", fields: { region: "Choose your province or territory." } };
    input.region = province.code;
  }

  // Free up anything abandoned, so a size someone walked away from is sellable.
  await releaseExpiredHolds().catch((e) => console.error("[checkout] hold sweep failed", e));

  // Merge repeated SKUs: one row per variant keeps the stock maths honest.
  const customer = await getCustomer();

  // Unpaid orders hold stock for HOLD_MINUTES. Cap how many one person can
  // have open, so nobody can keep sizes "sold out" without paying.
  const ipHash = await clientIpHash();
  const since = new Date(Date.now() - HOLD_MINUTES * 60_000);
  const [byEmail, byIp] = await Promise.all([
    db.order.count({ where: { status: "PENDING_PAYMENT", email: input.email.toLowerCase(), createdAt: { gt: since } } }),
    ipHash ? db.order.count({ where: { status: "PENDING_PAYMENT", clientIpHash: ipHash, createdAt: { gt: since } } }) : 0,
  ]);
  if (byEmail >= 2 || byIp >= 3) {
    return { ok: false, error: "You already have unpaid orders holding pieces. Pay for one from its order page, or try again in 30 minutes." };
  }
  const wanted = new Map<string, number>();
  for (const l of input.lines) wanted.set(l.sku, Math.min((wanted.get(l.sku) ?? 0) + l.qty, 5));

  for (let attempt = 0; ; attempt++) {
    try {
      const { id, code, token } = await createOrder(input, wanted, customer?.id, ipHash);

      const jar = await cookies();
      jar.set(orderCookie(code).name, token, {
        path: orderCookie(code).path,
        httpOnly: true,
        sameSite: "lax",
        secure: env.NODE_ENV === "production",
        maxAge: 60 * 60 * 24 * 180,
      });

      if (customer && input.saveAddress) await saveToAddressBook(customer.id, input).catch((e) => console.error("[checkout] address save failed", e));

      if (input.marketing) {
        await db.newsletterSubscriber
          .upsert({ where: { email: input.email.toLowerCase() }, create: { email: input.email.toLowerCase() }, update: { unsubscribedAt: null } })
          .catch((e) => console.error("[checkout] newsletter opt-in failed", e));
      }

      // Stock moved. Stale-while-revalidate is fine for everyone else's pages;
      // checkout itself never trusts the cached number.
      revalidateTag(CATALOG_TAG, "max");

      // Straight on to payment. If the session can't open, the order page
      // offers the button again; the pieces stay held either way.
      const pay = await startPayment(id);
      return { ok: true, code, payUrl: pay.ok ? pay.url : undefined, processor: pay.ok ? pay.processor : undefined };
    } catch (e) {
      if (e instanceof CheckoutStop) return { ok: false, error: e.message, ...e.extra };
      // Two orders drew the same code: draw again.
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002" && attempt < 3) continue;
      console.error("[checkout] order failed", e);
      return { ok: false, error: "We couldn't place your order. Nothing was charged — please try again." };
    }
  }
}

async function createOrder(input: z.output<typeof Input>, wanted: Map<string, number>, userId?: string, ipHash?: string | null) {
  const { token, hash } = newAccessToken();
  const code = newOrderCode();
  const currency = input.currency;

  const order = await db.$transaction(
    async (tx) => {
      const variants = await tx.variant.findMany({
        where: { sku: { in: [...wanted.keys()] } },
        include: {
          product: {
            include: {
              prices: { where: { currency } },
              images: { orderBy: { position: "asc" }, take: 1 },
            },
          },
        },
      });
      const bySku = new Map(variants.map((v) => [v.sku, v]));

      // Hold the stock first: the conditional decrement is the only check that
      // can't race. Collect every shortage so the buyer fixes the bag once.
      const shortages: Shortage[] = [];
      for (const [sku, qty] of wanted) {
        const v = bySku.get(sku);
        if (!v || v.product.status !== "ACTIVE" || v.product.prices.length === 0) {
          shortages.push({ sku, available: 0 });
          continue;
        }
        const held = await tx.variant.updateMany({ where: { id: v.id, stock: { gte: qty } }, data: { stock: { decrement: qty } } });
        if (held.count === 0) {
          const now = await tx.variant.findUnique({ where: { id: v.id }, select: { stock: true } });
          shortages.push({ sku, available: Math.max(0, now?.stock ?? 0) });
        }
      }
      if (shortages.length) {
        throw new CheckoutStop(
          shortages.length === 1 ? "One piece in your bag just sold out or ran low." : "Some pieces in your bag just sold out or ran low.",
          { shortages },
        );
      }

      const rate = await tx.shippingRate.findFirst({
        where: { id: input.rateId, active: true, currency, zone: { countries: { has: input.country } } },
      });
      if (!rate) throw new CheckoutStop("That delivery option isn't available for this country.", { fields: { rateId: "Choose a delivery option." } });

      let promoCodeId: string | undefined;
      let percentOff = 0;
      if (input.promo) {
        const promoCode = input.promo.toUpperCase();
        const promo = await tx.promoCode.findUnique({ where: { code: promoCode } });
        const now = new Date();
        const live = promo && promo.active && (!promo.startsAt || promo.startsAt <= now) && (!promo.endsAt || promo.endsAt > now);
        // Claim a redemption atomically; a capped code can't be over-spent by a rush.
        const claimed =
          live &&
          (await tx.$executeRaw`
            UPDATE "PromoCode" SET redemptions = redemptions + 1
            WHERE id = ${promo.id} AND ("maxRedemptions" IS NULL OR redemptions < "maxRedemptions")`);
        if (!claimed) throw new CheckoutStop(`${promoCode} can't be used any more. Remove it to continue.`, { fields: { promo: "This code has expired." } });
        promoCodeId = promo.id;
        percentOff = promo.percentOff;
      }

      const lines = [...wanted].map(([sku, qty]) => {
        const v = bySku.get(sku)!;
        const unit = v.product.prices[0].amount;
        return {
          variantId: v.id,
          sku,
          name: v.product.name,
          size: v.size,
          colour: v.product.colourName,
          imageUrl: v.product.images[0]?.url ?? null,
          unitAmount: unit,
          quantity: qty,
          lineTotal: unit * qty,
        };
      });
      const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
      const discount = Math.round((subtotal * percentOff) / 100);
      // GST/HST on Canadian deliveries: goods after discount, plus shipping.
      const tax = salesTax(input.country, input.region, subtotal - discount + rate.amount) ?? null;
      const expiresAt = new Date(Date.now() + HOLD_MINUTES * 60_000);

      return tx.order.create({
        select: { id: true },
        data: {
          code,
          accessTokenHash: hash,
          email: input.email.toLowerCase(),
          phone: input.phone,
          userId,
          clientIpHash: ipHash,
          currency,
          subtotal,
          discount,
          shippingTotal: rate.amount,
          taxTotal: tax?.amount ?? 0,
          taxLabel: tax?.label,
          total: subtotal - discount + rate.amount + (tax?.amount ?? 0),
          promoCodeId,
          shipFirstName: input.firstName,
          shipLastName: input.lastName,
          shipLine1: input.address1,
          shipLine2: input.address2,
          shipCity: input.city,
          shipRegion: input.region,
          shipPostalCode: input.postal,
          shipCountryCode: input.country,
          shippingMethod: `${rate.name} · ${rate.minDays}–${rate.maxDays} business days`,
          lines: { create: lines },
          reservations: { create: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity, expiresAt })) },
          events: { create: { type: "created", note: `Stock held for ${HOLD_MINUTES} minutes.` } },
        },
      });
    },
    { timeout: 15_000 },
  );

  return { id: order.id, code, token };
}

/** Adds the delivery address to the customer's book, unless it's already there. */
async function saveToAddressBook(userId: string, input: z.output<typeof Input>) {
  const fields = {
    firstName: input.firstName,
    lastName: input.lastName,
    line1: input.address1,
    line2: input.address2 ?? null,
    city: input.city,
    region: input.region,
    postalCode: input.postal ?? null,
    countryCode: input.country,
    phone: input.phone,
  };
  const existing = await db.address.findFirst({ where: { userId, line1: fields.line1, city: fields.city, countryCode: fields.countryCode, postalCode: fields.postalCode } });
  if (existing) return;
  const count = await db.address.count({ where: { userId } });
  await db.address.create({ data: { ...fields, userId, isDefault: count === 0 } });
}
