import type { MetadataRoute } from "next";

import { getCatalog, getCategories } from "@/features/catalog/repo";
import { PAGES } from "@/features/content/pages";
import { env } from "@/lib/env";

// Every page worth finding: the shop, stocked categories, each product with
// its image, and the content pages. Checkout and orders stay out.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.APP_URL.replace(/\/$/, "");
  const [products, categories] = await Promise.all([getCatalog(), getCategories()]);
  const stocked = categories.filter((c) => products.some((p) => p.category === c.slug));

  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/shop`, changeFrequency: "weekly", priority: 0.9 },
    ...stocked.map((c) => ({ url: `${base}/shop/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...products.map((p) => ({
      url: `${base}/products/${p.slug}`,
      lastModified: p.releasedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
      images: p.images.slice(0, 1).map((i) => `${base}${i.src}`),
    })),
    ...PAGES.map((p) => ({ url: `${base}/${p.slug}`, changeFrequency: "monthly" as const, priority: 0.3 })),
    { url: `${base}/contact`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
