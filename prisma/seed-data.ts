import type { Look, Product } from "../src/features/catalog/types";

// SEED DATA, loaded by prisma/seed.ts. The storefront reads the database, not
// this file. Prices are SAMPLE values; the real prices, fabric and size runs
// come from the client (through the admin, once it exists).

export const categories = [
  { slug: "clothing", name: "Clothing", blurb: "Vests, trousers and the pieces between." },
  { slug: "accessories", name: "Accessories", blurb: "Small hardware for big days." },
];

export const products: Product[] = [
  {
    slug: "cactus-utility-vest",
    name: "Cactus Utility Vest",
    category: "clothing",
    tagline: "Harness cut · four cargo pockets",
    description:
      "A harness-cut utility vest with adjustable shoulder straps, a front buckle strap and four bellows cargo pockets. Cut from the Cactus print with a solid black body panel.",
    colour: { name: "Cactus", swatch: "#6ad65c" },
    price: { USD: 18000, NGN: 25000000 },
    images: [
      { src: "/images/products/vest-front.png", alt: "Cactus Utility Vest, front view flat", view: "Front" },
      { src: "/images/products/vest-back.png", alt: "Cactus Utility Vest, back view flat", view: "Back" },
      { src: "/images/products/vest-side.png", alt: "Cactus Utility Vest, side view flat", view: "Side" },
    ],
    variants: [
      { sku: "ACH-VST-CAC-XS", size: "XS", stock: 4 },
      { sku: "ACH-VST-CAC-S", size: "S", stock: 9 },
      { sku: "ACH-VST-CAC-M", size: "M", stock: 2 },
      { sku: "ACH-VST-CAC-L", size: "L", stock: 7 },
      { sku: "ACH-VST-CAC-XL", size: "XL", stock: 0 },
    ],
    specs: [
      { label: "Pockets", value: "4 bellows cargo" },
      { label: "Closure", value: "Front buckle strap" },
      { label: "Straps", value: "2 adjustable shoulder straps" },
      { label: "Fabric", value: "[Fabric from client]" },
      { label: "Care", value: "[Care from client]" },
    ],
    callouts: [
      { label: "Strap adjuster", x: 60, y: 54 },
      { label: "Bellows pocket", x: 28, y: 66 },
      { label: "Front buckle", x: 51, y: 74 },
    ],
    hanger: "shoulder",
    isNew: true,
    popularity: 92,
    releasedAt: "2026-12-01",
  },
  {
    slug: "cactus-field-trouser",
    name: "Cactus Field Trouser",
    category: "clothing",
    tagline: "Tapered leg · turn-up hem",
    description:
      "A tapered field trouser with a flat waistband, slant pockets and a turn-up hem. Cut from the same Cactus print as the vest, so the two read as one set.",
    colour: { name: "Cactus", swatch: "#6ad65c" },
    price: { USD: 16000, NGN: 22000000 },
    images: [
      { src: "/images/products/trouser-front.png", alt: "Cactus Field Trouser, front view flat", view: "Front" },
      { src: "/images/products/trouser-back.png", alt: "Cactus Field Trouser, back view flat", view: "Back" },
      { src: "/images/products/trouser-side.png", alt: "Cactus Field Trouser, side view flat", view: "Side" },
    ],
    variants: [
      { sku: "ACH-TRS-CAC-XS", size: "XS", stock: 3 },
      { sku: "ACH-TRS-CAC-S", size: "S", stock: 6 },
      { sku: "ACH-TRS-CAC-M", size: "M", stock: 8 },
      { sku: "ACH-TRS-CAC-L", size: "L", stock: 1 },
      { sku: "ACH-TRS-CAC-XL", size: "XL", stock: 5 },
    ],
    specs: [
      { label: "Fit", value: "Tapered" },
      { label: "Hem", value: "Turn-up cuff" },
      { label: "Waist", value: "Flat waistband" },
      { label: "Fabric", value: "[Fabric from client]" },
      { label: "Care", value: "[Care from client]" },
    ],
    callouts: [
      { label: "Flat waistband", x: 50, y: 10 },
      { label: "Slant pocket", x: 70, y: 22 },
      { label: "Turn-up hem", x: 34, y: 92 },
    ],
    hanger: "clip",
    isNew: true,
    popularity: 78,
    releasedAt: "2026-12-01",
  },
];

// ---------------------------------------------------------------------------
// PLACEHOLDER PIECES. Original flat drawings of garment types (tee, hoodie,
// jean...) so the rack and the set carousel can be judged at a realistic
// catalogue size. They are NOT the client's products: delete this block and
// /images/products/placeholder/ before launch.
// ---------------------------------------------------------------------------
type Draft = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  colour: Product["colour"];
  usd: number;
  hanger: Product["hanger"];
  specs: Product["specs"];
};

const DRAFTS: Draft[] = [
  { slug: "heavy-tee", name: "Heavy Tee", tagline: "Boxy cut · 300gsm jersey", description: "A boxy heavyweight tee with a dropped shoulder and a small ACH wordmark on the chest.", colour: { name: "Black", swatch: "#1c1e1f" }, usd: 6000, hanger: "shoulder", specs: [{ label: "Fit", value: "Boxy" }, { label: "Weight", value: "300gsm" }] },
  { slug: "olive-hoodie", name: "Field Hoodie", tagline: "Kangaroo pocket · rib hem", description: "A heavyweight pullover hoodie with a double-layer hood and a kangaroo pocket.", colour: { name: "Olive", swatch: "#5b6340" }, usd: 12000, hanger: "shoulder", specs: [{ label: "Fit", value: "Relaxed" }, { label: "Pocket", value: "Kangaroo" }] },
  { slug: "rust-crewneck", name: "Crewneck Sweat", tagline: "Loopback fleece · rib trims", description: "A loopback crewneck with deep rib cuffs and hem.", colour: { name: "Rust", swatch: "#6b3426" }, usd: 11000, hanger: "shoulder", specs: [{ label: "Fit", value: "Regular" }, { label: "Fabric", value: "Loopback fleece" }] },
  { slug: "varsity-jacket", name: "Varsity Jacket", tagline: "Contrast sleeves · snap front", description: "A varsity jacket with contrast sleeves, striped rib trims, a chenille A on the chest and ACH across the back.", colour: { name: "Ink / Bone", swatch: "#18221f" }, usd: 32000, hanger: "shoulder", specs: [{ label: "Closure", value: "Snap front" }, { label: "Trims", value: "Striped rib" }] },
  { slug: "distressed-tank", name: "Distressed Tank", tagline: "Washed · painted logo", description: "A washed tank with a painted ACH logo and hand-finished distressing.", colour: { name: "Washed Black", swatch: "#2a2b2b" }, usd: 5500, hanger: "shoulder", specs: [{ label: "Fit", value: "Relaxed" }, { label: "Finish", value: "Washed, distressed" }] },
  { slug: "lightwash-jean", name: "Wide Jean", tagline: "Wide leg · light wash", description: "A wide-leg five-pocket jean in a light vintage wash.", colour: { name: "Light Wash", swatch: "#93adc6" }, usd: 14000, hanger: "clip", specs: [{ label: "Fit", value: "Wide leg" }, { label: "Rise", value: "Mid" }] },
  { slug: "pleated-trouser", name: "Pleated Trouser", tagline: "Double pleat · pressed crease", description: "A double-pleated wide trouser with a pressed crease and slant pockets.", colour: { name: "Grey", swatch: "#8a8d8b" }, usd: 15000, hanger: "clip", specs: [{ label: "Fit", value: "Wide" }, { label: "Pleats", value: "Double" }] },
  { slug: "cargo-short", name: "Cargo Short", tagline: "Flap cargo pockets · knee length", description: "A knee-length cargo short with flap pockets on both legs.", colour: { name: "Stone", swatch: "#b4a78b" }, usd: 9000, hanger: "clip", specs: [{ label: "Length", value: "Knee" }, { label: "Pockets", value: "6" }] },
];

products.push(
  ...DRAFTS.map((d, i): Product => {
    const code = d.slug.slice(0, 3).toUpperCase();
    return {
      slug: d.slug,
      name: d.name,
      category: "clothing",
      tagline: d.tagline,
      description: d.description,
      colour: d.colour,
      // NGN at a flat 1,400 per USD, rounded: sample values like the rest.
      price: { USD: d.usd, NGN: Math.round((d.usd * 1400) / 100000) * 100000 },
      images: (["front", "back"] as const).map((view) => ({
        src: `/images/products/placeholder/${d.slug}-${view}.png`,
        alt: `${d.name}, ${view} view flat`,
        view: view === "front" ? "Front" : "Back",
      })),
      variants: ["XS", "S", "M", "L", "XL"].map((size, j) => ({
        sku: `ACH-${code}-${size}`,
        size,
        stock: (i * 3 + j * 5) % 9,
      })),
      specs: [...d.specs, { label: "Fabric", value: "[Placeholder]" }],
      callouts: [],
      hanger: d.hanger,
      isNew: i < 4,
      popularity: 70 - i * 5,
      releasedAt: `2026-11-${String(28 - i * 2).padStart(2, "0")}`,
    };
  }),
);

// Stage frames. The Cactus flats and the placeholder flats are drawn at
// different scales, so each family has its own layout.
const CACTUS_LAYOUT = [
  { pin: { x: 38, y: 34 }, frame: { left: 20, top: 0, width: 60, z: 2 } },
  { pin: { x: 58, y: 76 }, frame: { left: 17, top: 34, width: 66, z: 1 } },
];
const TOP = { pin: { x: 40, y: 28 }, frame: { left: 13, top: 2, width: 74, z: 2 } };
const BOTTOM = { pin: { x: 60, y: 74 }, frame: { left: 18, top: 37, width: 64, z: 1 } };

const set = (slug: string, title: string, top: string, bottom: string): Look => ({
  slug,
  title,
  pieces: [
    { slug: top, ...TOP },
    { slug: bottom, ...BOTTOM },
  ],
});

export const looks: Look[] = [
  {
    slug: "the-cactus-set",
    title: "The Cactus Set",
    pieces: [
      { slug: "cactus-utility-vest", ...CACTUS_LAYOUT[0] },
      { slug: "cactus-field-trouser", ...CACTUS_LAYOUT[1] },
    ],
  },
  set("studio-day", "Studio Day", "heavy-tee", "lightwash-jean"),
  set("off-duty", "Off Duty", "olive-hoodie", "pleated-trouser"),
  set("workroom", "Workroom", "rust-crewneck", "lightwash-jean"),
  set("after-dark", "After Dark", "varsity-jacket", "pleated-trouser"),
  set("heat", "Heat", "distressed-tank", "cargo-short"),
];
