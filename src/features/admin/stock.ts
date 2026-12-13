import "server-only";

import { db } from "@/lib/db";

import { LOW_STOCK as LOW } from "./constants";

export { LOW_STOCK as LOW } from "./constants";

export type StockSize = { id: string; size: string; stock: number; held: number };
export type StockProduct = { id: string; slug: string; name: string; colour: string; image: string | null; status: "DRAFT" | "ACTIVE" | "ARCHIVED"; sizes: StockSize[] };

/**
 * Every product with its sizes, what's available, how many are held in open
 * checkouts. Sold-out and low sizes come first.
 */
export async function getStock(): Promise<StockProduct[]> {
  const now = new Date();
  const products = await db.product.findMany({
    include: {
      images: { orderBy: { position: "asc" }, take: 1 },
      variants: {
        orderBy: { position: "asc" },
        include: {
          reservations: { where: { releasedAt: null, convertedAt: null, expiresAt: { gt: now } }, select: { quantity: true } },
        },
      },
    },
    orderBy: { name: "asc" },
  });

  const rows = products.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    colour: p.colourName,
    image: p.images[0]?.url ?? null,
    status: p.status,
    sizes: p.variants.map((v) => ({
      id: v.id,
      size: v.size,
      stock: v.stock,
      held: v.reservations.reduce((a, r) => a + r.quantity, 0),
    })),
  }));

  const urgency = (p: StockProduct) =>
    p.sizes.reduce((a, s) => a + (s.stock === 0 ? 10 : s.stock <= LOW ? 1 : 0), 0);
  return rows.sort((a, b) => urgency(b) - urgency(a));
}
