import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Reveal } from "@/components/ui/reveal";
import { ProductCard } from "@/features/catalog/components/product-card";
import { ProductGallery } from "@/features/catalog/components/product-gallery";
import { ProductPurchase } from "@/features/catalog/components/product-purchase";
import { ShopTheSet } from "@/features/catalog/components/shop-the-set";
import { getLookFor, getRelated } from "@/features/catalog/queries";
import { getCatalog, getCategories, getLooks, getProductBySlug } from "@/features/catalog/repo";
import type { Product } from "@/features/catalog/types";
import { getDestinations } from "@/features/checkout/shipping";
import { env } from "@/lib/env";

export async function generateStaticParams() {
  return (await getCatalog()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) return {};
  const image = p.images[0];
  return {
    title: p.name,
    description: p.description,
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: { title: `${p.name} · ACH`, description: p.tagline || p.description, images: image ? [{ url: image.src, alt: image.alt }] : undefined },
  };
}

// Sync page, params read inside Suspense: keeps one prefetched shell for every
// product link instead of one per slug.
export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductDetail params={params} />
    </Suspense>
  );
}

function ProductSkeleton() {
  return (
    <div className="pt-[72px]" aria-busy="true">
      <div className="container-page py-6">
        <div className="h-3 w-48 animate-pulse bg-sand-2" />
      </div>
      <div className="lg:container-page grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
        <div className="aspect-[4/5] animate-pulse bg-sand-2" />
        <div className="container-page flex flex-col gap-4 lg:px-0!">
          <div className="h-12 w-3/4 animate-pulse bg-sand-2" />
          <div className="h-4 w-1/3 animate-pulse bg-sand-2" />
          <div className="mt-8 h-12 w-full animate-pulse bg-sand-2" />
        </div>
      </div>
    </div>
  );
}

async function ProductDetail({ params }: Pick<PageProps<"/products/[slug]">, "params">) {
  const { slug } = await params;
  const [catalog, looks, categories, destinations] = await Promise.all([getCatalog(), getLooks(), getCategories(), getDestinations()]);
  const product = catalog.find((p) => p.slug === slug);
  if (!product) notFound();
  const category = categories.find((c) => c.slug === product.category);
  const look = getLookFor(looks, slug);
  const related = getRelated(catalog, slug).filter((p) => !look?.pieces.some((x) => x.slug === p.slug));

  return (
    <div className="pb-20 pt-[72px] lg:pb-0">
      <ProductJsonLd product={product} category={category?.name} />
      <div className="container-page">
        <nav aria-label="Breadcrumb" className="eyebrow flex gap-2 py-6 text-[10px] text-stone">
          <Link href="/" className="hover:text-ink">Home</Link>/
          <Link href={`/shop/${product.category}`} className="hover:text-ink">{category?.name ?? "Shop"}</Link>/
          <span className="text-ink">{product.name}</span>
        </nav>
      </div>

      <div className="lg:container-page grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
        <ProductGallery images={product.images} name={product.name} />
        <div className="container-page lg:px-0!">
          <div className="lg:sticky lg:top-[96px]">
            <ProductPurchase product={product} destinations={destinations} />
          </div>
        </div>
      </div>

      {look && (
        <div className="mt-24 lg:mt-32">
          <ShopTheSet looks={[look]} products={catalog} tone="light" heading="Complete the set" />
        </div>
      )}

      {related.length > 0 && (
        <section className="container-page py-24 lg:py-32">
          <Reveal className="mb-10 flex items-end justify-between">
            <h2 className="display text-[clamp(40px,5vw,72px)]">You may also like</h2>
          </Reveal>
          <div className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-6 sm:gap-y-14 lg:grid-cols-3">
            {related.map((p, i) => (
              <Reveal key={p.slug} delay={i * 0.06}>
                <ProductCard product={p} />
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/**
 * Product structured data, so search results can show price and stock.
 * One offer per currency; nothing here that the page doesn't show.
 */
function ProductJsonLd({ product, category }: { product: Product; category?: string }) {
  const base = env.APP_URL.replace(/\/$/, "");
  const url = `${base}/products/${product.slug}`;
  const inStock = product.variants.some((v) => v.stock > 0);
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.images.map((i) => `${base}${i.src}`),
    sku: product.variants[0]?.sku,
    color: product.colour.name,
    category,
    brand: { "@type": "Brand", name: "ACH" },
    offers: (["USD", "NGN"] as const).map((currency) => ({
      "@type": "Offer",
      url,
      priceCurrency: currency,
      price: (product.price[currency] / 100).toFixed(2),
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    })),
  };
  // "<" escaped so a product description can never close the script tag.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
