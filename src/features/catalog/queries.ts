import type { Currency } from "@/lib/money";

import { looks, products } from "./data";
import type { CategorySlug, Look, Product, SortKey } from "./types";

export const CATEGORIES: Array<{ slug: CategorySlug; name: string; blurb: string }> = [
  { slug: "clothing", name: "Clothing", blurb: "Vests, trousers and the pieces between." },
  { slug: "accessories", name: "Accessories", blurb: "Small hardware for big days." },
];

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

export function getProduct(slug: string) {
  return products.find((p) => p.slug === slug);
}

export function getAllProducts() {
  return products;
}

export function getCategory(slug: string) {
  return CATEGORIES.find((c) => c.slug === slug);
}

export function getColours() {
  return [...new Map(products.map((p) => [p.colour.name, p.colour])).values()];
}

export function isInStock(p: Product) {
  return p.variants.some((v) => v.stock > 0);
}

export function getRelated(slug: string, limit = 4) {
  return products.filter((p) => p.slug !== slug).slice(0, limit);
}

export function filterProducts(f: ShopFilters) {
  let list = products.filter((p) => {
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

  list = [...list].sort(by);
  return list;
}

export function getLooks(): Look[] {
  return looks;
}

/** The first look a product appears in, for "Shop the set" on its page. */
export function getLookFor(slug: string): Look | undefined {
  return looks.find((l) => l.pieces.some((p) => p.slug === slug));
}
