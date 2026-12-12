import type { PriceSet } from "@/lib/money";

// View models for the storefront. These are deliberately NOT Prisma types:
// when the schema lands, a mapper turns DB rows into these, and no component
// changes.

export type CategorySlug = string;

export type Category = { slug: CategorySlug; name: string; blurb: string };

export type ProductImage = {
  src: string;
  alt: string;
  /** Short label for the view switcher: SIDE / FRONT / BACK */
  view: string;
};

export type Variant = {
  sku: string;
  size: string;
  stock: number;
};

export type Callout = {
  label: string;
  /** Position on the front image, in % of its box */
  x: number;
  y: number;
};

export type Product = {
  slug: string;
  name: string;
  category: CategorySlug;
  tagline: string;
  description: string;
  colour: { name: string; swatch: string };
  price: PriceSet;
  images: ProductImage[];
  variants: Variant[];
  specs: Array<{ label: string; value: string }>;
  callouts: Callout[];
  /** Which hanger it goes on, on the homepage rack. */
  hanger: "shoulder" | "clip";
  isNew: boolean;
  /** Higher sells more. Drives "Best sellers" and popularity sort. */
  popularity: number;
  /** ISO date */
  releasedAt: string;
};

export type SortKey = "featured" | "newest" | "price-asc" | "price-desc" | "popular";

/**
 * A styled outfit. `image` is a model photo once the shoot lands; until then
 * the stage composes the pieces' front flats using each piece's `frame`.
 */
export type Look = {
  slug: string;
  title: string;
  image?: { src: string; alt: string };
  pieces: Array<{
    slug: string;
    /** Pin position on the stage, in % */
    pin: { x: number; y: number };
    /** Where the flat sits on the composed stage, in % of stage width */
    frame: { left: number; top: number; width: number; z: number };
  }>;
};
