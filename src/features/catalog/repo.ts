import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

import type { Category, Look, Product } from "./types";

// Catalogue reads. Each is a cached function: the output lands in the static
// shell at build time and is reused across requests. Anything that changes the
// catalogue (admin edits, stock moving at checkout) calls
// revalidateTag(CATALOG_TAG) so the next request reads fresh rows.
//
// The catalogue is small, so one cached list feeds every page and per-product
// lookups filter it in memory. Past a few hundred products, split this into
// per-slug and per-category queries.

export const CATALOG_TAG = "catalog";
const NEW_FOR_DAYS = 45;

const productInclude = {
  category: { select: { slug: true } },
  prices: true,
  images: { orderBy: { position: "asc" } },
  variants: { orderBy: { position: "asc" } },
  specs: { orderBy: { position: "asc" } },
  callouts: { orderBy: { position: "asc" } },
} satisfies Prisma.ProductInclude;

type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

/** DB row to the storefront view model. Components only ever see Product. */
function toProduct(row: ProductRow, now: number): Product {
  const price = { USD: 0, NGN: 0 };
  for (const p of row.prices) price[p.currency] = p.amount;
  return {
    slug: row.slug,
    name: row.name,
    category: row.category.slug,
    tagline: row.tagline,
    description: row.description,
    colour: { name: row.colourName, swatch: row.colourSwatch },
    price,
    images: row.images.map((i) => ({ src: i.url, alt: i.alt, view: i.view })),
    variants: row.variants.map((v) => ({ sku: v.sku, size: v.size, stock: v.stock })),
    specs: row.specs.map((s) => ({ label: s.label, value: s.value })),
    callouts: row.callouts.map((c) => ({ label: c.label, x: c.x, y: c.y })),
    hanger: row.hanger === "CLIP" ? "clip" : "shoulder",
    isNew: now - row.releasedAt.getTime() < NEW_FOR_DAYS * 86_400_000,
    popularity: row.popularity,
    releasedAt: row.releasedAt.toISOString(),
  };
}

/** Every product on sale, best sellers first. Only products priced in every currency are sellable. */
export async function getCatalog(): Promise<Product[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");

  const rows = await db.product.findMany({
    where: { status: "ACTIVE" },
    include: productInclude,
    orderBy: [{ popularity: "desc" }, { createdAt: "asc" }],
  });
  const now = Date.now();
  return rows.filter((r) => r.prices.length === 2).map((r) => toProduct(r, now));
}

export async function getProductBySlug(slug: string): Promise<Product | undefined> {
  return (await getCatalog()).find((p) => p.slug === slug);
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");

  return db.category.findMany({ orderBy: { position: "asc" }, select: { slug: true, name: true, blurb: true } });
}

/** Published looks whose pieces are all on sale. */
export async function getLooks(): Promise<Look[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");

  const rows = await db.look.findMany({
    where: { published: true },
    orderBy: { position: "asc" },
    include: { pieces: { orderBy: { position: "asc" }, include: { product: { select: { slug: true, status: true } } } } },
  });
  return rows
    .filter((l) => l.pieces.length > 0 && l.pieces.every((p) => p.product.status === "ACTIVE"))
    .map((l) => ({
      slug: l.slug,
      title: l.title,
      image: l.imageUrl ? { src: l.imageUrl, alt: l.imageAlt ?? l.title } : undefined,
      pieces: l.pieces.map((p) => ({
        slug: p.product.slug,
        pin: { x: p.pinX, y: p.pinY },
        frame: { left: p.frameLeft, top: p.frameTop, width: p.frameWidth, z: p.frameZ },
      })),
    }));
}
