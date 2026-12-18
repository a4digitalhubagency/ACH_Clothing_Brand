import "server-only";

import { db } from "@/lib/db";
import type { Currency } from "@/lib/money";

export type EditableProduct = {
  id: string;
  slug: string;
  name: string;
  categoryId: string;
  tagline: string;
  description: string;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  colourName: string;
  colourSwatch: string;
  hanger: "SHOULDER" | "CLIP";
  cad: number;
  usd: number;
  ngn: number;
  images: Array<{ url: string; view: string }>;
  sizes: Array<{ id?: string; size: string; stock: number }>;
  specs: Array<{ label: string; value: string }>;
};

export async function getAdminCategories() {
  return db.category.findMany({ orderBy: { position: "asc" }, select: { id: true, name: true } });
}

/** A product as the edit form needs it: prices in whole units, images and sizes in order. */
export async function getEditableProduct(id: string): Promise<EditableProduct | null> {
  const p = await db.product.findUnique({
    where: { id },
    include: {
      prices: true,
      images: { orderBy: { position: "asc" } },
      variants: { orderBy: { position: "asc" } },
      specs: { orderBy: { position: "asc" } },
    },
  });
  if (!p) return null;
  const price = (c: Currency) => (p.prices.find((x) => x.currency === c)?.amount ?? 0) / 100;
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    categoryId: p.categoryId,
    tagline: p.tagline,
    description: p.description,
    status: p.status,
    colourName: p.colourName,
    colourSwatch: p.colourSwatch,
    hanger: p.hanger,
    cad: price("CAD"),
    usd: price("USD"),
    ngn: price("NGN"),
    images: p.images.map((i) => ({ url: i.url, view: i.view })),
    sizes: p.variants.map((v) => ({ id: v.id, size: v.size, stock: v.stock })),
    specs: p.specs.map((s) => ({ label: s.label, value: s.value })),
  };
}
