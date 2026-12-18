import "server-only";

import { env } from "@/lib/env";

// Shippo (https://docs.goshippo.com): rates for a parcel, then a label bought
// from one of them. Shippo is the owner's courier account (Canada Post, UPS,
// ...); the store never charges the customer from here.
//   POST /shipments/     addresses + parcel (+ customs abroad) → rates
//   POST /transactions/  a rate → label, tracking number, tracking link
//   GET  /transactions/x a fresh label link (label links expire)

export type Parcel = { weightKg: number; lengthCm: number; widthCm: number; heightCm: number };

export type Rate = {
  id: string;
  carrier: string;
  service: string;
  amount: string;
  currency: string;
  days: number | null;
};

export type Label = { id: string; carrier: string; trackingNumber: string | null; trackingUrl: string | null; labelUrl: string };

type ShipTo = {
  code: string;
  email: string;
  phone: string;
  currency: string;
  shipFirstName: string;
  shipLastName: string;
  shipLine1: string;
  shipLine2: string | null;
  shipCity: string;
  shipRegion: string;
  shipPostalCode: string | null;
  shipCountryCode: string;
  lines: Array<{ name: string; quantity: number; lineTotal: number }>;
};

/** Labels can be bought once the token and the ship-from address are set. */
export function shippoReady() {
  return Boolean(env.SHIPPO_API_TOKEN && from());
}

function from() {
  const { SHIP_FROM_NAME: name, SHIP_FROM_STREET: street1, SHIP_FROM_CITY: city, SHIP_FROM_PROVINCE: state, SHIP_FROM_POSTAL: zip, SHIP_FROM_PHONE: phone, SHIP_FROM_EMAIL: email } = env;
  if (!name || !street1 || !city || !state || !zip || !phone || !email) return null;
  return { name, street1, city, state, zip, country: env.SHIP_FROM_COUNTRY, phone, email };
}

async function call<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const base = (env.SHIPPO_API_BASE_URL ?? "https://api.goshippo.com").replace(/\/$/, "");
  const res = await fetch(`${base}${path}`, {
    method: init?.method ?? "GET",
    headers: { Authorization: `ShippoToken ${env.SHIPPO_API_TOKEN}`, "Content-Type": "application/json", Accept: "application/json" },
    body: init?.body ? JSON.stringify(init.body) : undefined,
    signal: AbortSignal.timeout(25_000),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new ShippoError(messagesOf(body) || `Shippo answered ${res.status}.`);
  return body as T;
}

export class ShippoError extends Error {}

function messagesOf(body: unknown): string {
  if (!body || typeof body !== "object") return "";
  const b = body as { messages?: Array<{ text?: string } | string>; detail?: string };
  const list = (b.messages ?? []).map((m) => (typeof m === "string" ? m : m.text)).filter(Boolean);
  return list.join(" ") || b.detail || "";
}

const major = (minor: number) => (minor / 100).toFixed(2);

/** Every rate the owner's carriers offer for this order and parcel, cheapest first. */
export async function getRates(order: ShipTo, parcel: Parcel): Promise<Rate[]> {
  const origin = from();
  if (!origin) throw new ShippoError("Add the ship-from address first.");

  const abroad = order.shipCountryCode !== origin.country;
  const units = order.lines.reduce((n, l) => n + l.quantity, 0) || 1;
  const shipment = await call<{
    rates?: Array<{ object_id: string; provider: string; servicelevel?: { name?: string }; amount: string; currency: string; estimated_days?: number | null }>;
    messages?: Array<{ text?: string }>;
  }>("/shipments/", {
    method: "POST",
    body: {
      address_from: origin,
      address_to: {
        name: `${order.shipFirstName} ${order.shipLastName}`,
        street1: order.shipLine1,
        street2: order.shipLine2 ?? "",
        city: order.shipCity,
        state: order.shipRegion,
        zip: order.shipPostalCode ?? "",
        country: order.shipCountryCode,
        phone: order.phone,
        email: order.email,
      },
      parcels: [
        { length: String(parcel.lengthCm), width: String(parcel.widthCm), height: String(parcel.heightCm), distance_unit: "cm", weight: String(parcel.weightKg), mass_unit: "kg" },
      ],
      // Parcels leaving the country need customs paperwork: one item per line.
      customs_declaration: abroad
        ? {
            contents_type: "MERCHANDISE",
            non_delivery_option: "RETURN",
            certify: true,
            certify_signer: origin.name,
            // The customer pays any duties on delivery (the client's call).
            // Canada Post only takes US parcels duties-prepaid, so for the US
            // the rates offered will be UPS and the other couriers.
            incoterm: "DDU",
            items: order.lines.map((l) => ({
              description: l.name.slice(0, 45),
              quantity: l.quantity,
              net_weight: ((parcel.weightKg / units) * l.quantity).toFixed(3),
              mass_unit: "kg",
              value_amount: major(l.lineTotal),
              value_currency: order.currency,
              origin_country: origin.country,
            })),
          }
        : undefined,
      metadata: order.code,
      async: false,
    },
  });

  const rates = (shipment.rates ?? []).map((r) => ({
    id: r.object_id,
    carrier: r.provider,
    service: r.servicelevel?.name ?? "",
    amount: r.amount,
    currency: r.currency,
    days: r.estimated_days ?? null,
  }));
  if (rates.length === 0) throw new ShippoError(messagesOf(shipment) || "No carrier offered a rate for this parcel. Check the address and size.");
  return rates.sort((a, b) => Number(a.amount) - Number(b.amount));
}

type Transaction = { object_id: string; status: string; tracking_number?: string | null; tracking_url_provider?: string | null; label_url?: string | null; messages?: Array<{ text?: string }> };

/** Buys the label. This spends money on the owner's Shippo account. */
export async function buyLabel(rateId: string, orderCode: string): Promise<Label> {
  const rate = await call<{ provider: string; servicelevel?: { name?: string } }>(`/rates/${encodeURIComponent(rateId)}`);
  const tx = await call<Transaction>("/transactions/", {
    method: "POST",
    body: { rate: rateId, label_file_type: "PDF_4x6", metadata: orderCode, async: false },
  });
  if (tx.status !== "SUCCESS" || !tx.label_url) throw new ShippoError(messagesOf(tx) || "Shippo couldn’t create the label.");
  return {
    id: tx.object_id,
    carrier: [rate.provider, rate.servicelevel?.name].filter(Boolean).join(" "),
    trackingNumber: tx.tracking_number || null,
    trackingUrl: tx.tracking_url_provider?.startsWith("https://") ? tx.tracking_url_provider : null,
    labelUrl: tx.label_url,
  };
}

/** A fresh link to an earlier label. */
export async function labelUrl(labelId: string): Promise<string> {
  const tx = await call<Transaction>(`/transactions/${encodeURIComponent(labelId)}`);
  if (!tx.label_url) throw new ShippoError("That label isn’t available any more.");
  return tx.label_url;
}
