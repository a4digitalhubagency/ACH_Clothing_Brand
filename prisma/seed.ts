// Seeds the catalogue the storefront preview runs on today (the Cactus pieces,
// the placeholder garments and the looks), plus SAMPLE shipping rates and the
// preview promo code. Safe to run repeatedly: rows are upserted by their
// natural keys and each product's children are replaced in one transaction.
//
//   npm run db:seed          (or automatically after `prisma migrate reset`)
//
// Uses DIRECT_URL (session mode) like the rest of the CLI; it does not import
// src/lib/db.ts, which is server-only and validates the full app env.

import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { looks, products } from "../src/features/catalog/data";
import { CATEGORIES } from "../src/features/catalog/queries";
import { PrismaClient } from "../src/generated/prisma/client";

const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!url) throw new Error("Set DIRECT_URL (or DATABASE_URL) before seeding.");

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

// SAMPLE rates in minor units, until the client confirms real ones.
const ZONES = [
  { name: "Nigeria", countries: ["NG"], rates: [{ name: "Standard", NGN: 500000, USD: 500, min: 2, max: 5 }] },
  { name: "United States", countries: ["US"], rates: [{ name: "Standard", NGN: 4200000, USD: 3000, min: 5, max: 10 }] },
  { name: "Canada", countries: ["CA"], rates: [{ name: "Standard", NGN: 4900000, USD: 3500, min: 6, max: 12 }] },
  {
    name: "Europe",
    countries: ["AT", "BE", "DE", "DK", "ES", "FI", "FR", "GB", "IE", "IT", "NL", "NO", "PL", "PT", "SE", "CH"],
    rates: [{ name: "Standard", NGN: 4900000, USD: 3500, min: 6, max: 12 }],
  },
];

async function main() {
  const categoryIds = new Map<string, string>();
  for (const [position, c] of CATEGORIES.entries()) {
    const row = await db.category.upsert({
      where: { slug: c.slug },
      create: { slug: c.slug, name: c.name, blurb: c.blurb, position },
      update: { name: c.name, blurb: c.blurb, position },
    });
    categoryIds.set(c.slug, row.id);
  }

  const productIds = new Map<string, string>();
  for (const p of products) {
    const fields = {
      name: p.name,
      tagline: p.tagline,
      description: p.description,
      status: "ACTIVE" as const,
      colourName: p.colour.name,
      colourSwatch: p.colour.swatch,
      hanger: p.hanger === "clip" ? ("CLIP" as const) : ("SHOULDER" as const),
      popularity: p.popularity,
      releasedAt: new Date(p.releasedAt),
      categoryId: categoryIds.get(p.category)!,
    };

    const id = await db.$transaction(async (tx) => {
      const row = await tx.product.upsert({ where: { slug: p.slug }, create: { slug: p.slug, ...fields }, update: fields });

      // Children have no natural key worth upserting on: replace them.
      await tx.productPrice.deleteMany({ where: { productId: row.id } });
      await tx.productImage.deleteMany({ where: { productId: row.id } });
      await tx.productSpec.deleteMany({ where: { productId: row.id } });
      await tx.productCallout.deleteMany({ where: { productId: row.id } });

      await tx.productPrice.createMany({
        data: (["USD", "NGN"] as const).map((currency) => ({ productId: row.id, currency, amount: p.price[currency] })),
      });
      await tx.productImage.createMany({
        data: p.images.map((img, position) => ({ productId: row.id, url: img.src, alt: img.alt, view: img.view, position })),
      });
      await tx.productSpec.createMany({
        data: p.specs.map((s, position) => ({ productId: row.id, label: s.label, value: s.value, position })),
      });
      await tx.productCallout.createMany({
        data: p.callouts.map((c, position) => ({ productId: row.id, label: c.label, x: c.x, y: c.y, position })),
      });

      // Variants are upserted by SKU, not replaced: order lines point at them.
      for (const [position, v] of p.variants.entries()) {
        await tx.variant.upsert({
          where: { sku: v.sku },
          create: { sku: v.sku, size: v.size, stock: v.stock, position, productId: row.id },
          update: { size: v.size, stock: v.stock, position, productId: row.id },
        });
      }
      return row.id;
    });
    productIds.set(p.slug, id);
  }

  for (const [position, l] of looks.entries()) {
    await db.$transaction(async (tx) => {
      const fields = { title: l.title, imageUrl: l.image?.src ?? null, imageAlt: l.image?.alt ?? null, position, published: true };
      const row = await tx.look.upsert({ where: { slug: l.slug }, create: { slug: l.slug, ...fields }, update: fields });
      await tx.lookPiece.deleteMany({ where: { lookId: row.id } });
      await tx.lookPiece.createMany({
        data: l.pieces.map((piece, i) => ({
          lookId: row.id,
          productId: productIds.get(piece.slug)!,
          position: i,
          pinX: piece.pin.x,
          pinY: piece.pin.y,
          frameLeft: piece.frame.left,
          frameTop: piece.frame.top,
          frameWidth: piece.frame.width,
          frameZ: piece.frame.z,
        })),
      });
    });
  }

  for (const z of ZONES) {
    const zone = await db.shippingZone.upsert({
      where: { name: z.name },
      create: { name: z.name, countries: z.countries },
      update: { countries: z.countries },
    });
    for (const r of z.rates) {
      for (const currency of ["USD", "NGN"] as const) {
        const data = { amount: r[currency], minDays: r.min, maxDays: r.max, active: true };
        await db.shippingRate.upsert({
          where: { zoneId_name_currency: { zoneId: zone.id, name: r.name, currency } },
          create: { zoneId: zone.id, name: r.name, currency, ...data },
          update: data,
        });
      }
    }
  }

  // The preview promo code. Remove or deactivate before launch.
  await db.promoCode.upsert({
    where: { code: "ACH10" },
    create: { code: "ACH10", percentOff: 10 },
    update: { percentOff: 10, active: true },
  });

  console.log(`Seeded ${CATEGORIES.length} categories, ${products.length} products, ${looks.length} looks, ${ZONES.length} shipping zones.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
