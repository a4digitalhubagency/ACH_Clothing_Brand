import type { Currency } from "@/lib/money";

import type { CategorySlug, Look, Product, SortKey } from "./types";

// Pure helpers over catalogue data. No I/O here: the server reads the data
// through ./repo.ts and passes it in, and client components can import these.

export const SORTS: Array<{ key: SortKey; label: string }> = [
  { key: "featured", label: "Featured" },
  { key: "newest", label: "Newest" },
  { key: "popular", label: "Most popular" },
  { key: "price-asc", label: "Price: low to high" },
  { key: "price-desc", label: "Price: high to low" },
];

export const ALL_SIZES = ["XS", "S", "M", "L", "XL"];

export type ShopFilters = {
  category?: CategorySlug;
  sizes: string[];
  colours: string[];
  newOnly: boolean;
  maxPrice?: number; // in major units of `currency`
  sort: SortKey;
  currency: Currency;
};

export function getColours(products: Product[]) {
  return [...new Map(products.map((p) => [p.colour.name, p.colour])).values()];
}

export function isInStock(p: Product) {
  return p.variants.some((v) => v.stock > 0);
}

export function getRelated(products: Product[], slug: string, limit = 4) {
  return products.filter((p) => p.slug !== slug).slice(0, limit);
}

/** The first look a product appears in, for "Complete the set" on its page. */
export function getLookFor(looks: Look[], slug: string): Look | undefined {
  return looks.find((l) => l.pieces.some((p) => p.slug === slug));
}

export function filterProducts(products: Product[], f: ShopFilters) {
  const list = products.filter((p) => {
    if (f.category && p.category !== f.category) return false;
    if (f.newOnly && !p.isNew) return false;
    if (f.colours.length && !f.colours.includes(p.colour.name)) return false;
    if (f.sizes.length && !p.variants.some((v) => f.sizes.includes(v.size) && v.stock > 0)) return false;
    if (f.maxPrice != null && p.price[f.currency] / 100 > f.maxPrice) return false;
    return true;
  });

  const by = {
    featured: (a: Product, b: Product) => Number(b.isNew) - Number(a.isNew) || b.popularity - a.popularity,
    newest: (a: Product, b: Product) => b.releasedAt.localeCompare(a.releasedAt),
    popular: (a: Product, b: Product) => b.popularity - a.popularity,
    "price-asc": (a: Product, b: Product) => a.price[f.currency] - b.price[f.currency],
    "price-desc": (a: Product, b: Product) => b.price[f.currency] - a.price[f.currency],
  }[f.sort];

  return [...list].sort(by);
}
