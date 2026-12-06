import type { Look, Product } from "./types";

// PREVIEW DATA. Prices are SAMPLE values for layout and cart maths only;
// the real prices, fabric and size runs come from the client. Replaced by
// the database once the schema lands.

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

// Stage frames for the composed look: vest over trouser.
const CACTUS_LAYOUT = [
  { pin: { x: 38, y: 34 }, frame: { left: 20, top: 0, width: 60, z: 2 } },
  { pin: { x: 58, y: 76 }, frame: { left: 17, top: 34, width: 66, z: 1 } },
];

export const looks: Look[] = [
  {
    slug: "the-cactus-set",
    title: "The Cactus Set",
    pieces: [
      { slug: "cactus-utility-vest", ...CACTUS_LAYOUT[0] },
      { slug: "cactus-field-trouser", ...CACTUS_LAYOUT[1] },
    ],
  },
];
