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

export async function generateStaticParams() {
  return (await getCatalog()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  return p ? { title: p.name, description: p.description } : {};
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
      <div className="lg:container-page grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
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
  const [catalog, looks, categories] = await Promise.all([getCatalog(), getLooks(), getCategories()]);
  const product = catalog.find((p) => p.slug === slug);
  if (!product) notFound();
  const category = categories.find((c) => c.slug === product.category);
  const look = getLookFor(looks, slug);
  const related = getRelated(catalog, slug).filter((p) => !look?.pieces.some((x) => x.slug === p.slug));

  return (
    <div className="pt-[72px]">
      <div className="container-page">
        <nav aria-label="Breadcrumb" className="eyebrow flex gap-2 py-6 text-[10px] text-stone">
          <Link href="/" className="hover:text-ink">Home</Link>/
          <Link href={`/shop/${product.category}`} className="hover:text-ink">{category?.name ?? "Shop"}</Link>/
          <span className="text-ink">{product.name}</span>
        </nav>
      </div>

      <div className="lg:container-page grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
        <ProductGallery images={product.images} name={product.name} />
        <div className="container-page lg:px-0!">
          <div className="lg:sticky lg:top-[96px]">
            <ProductPurchase product={product} />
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
          <div className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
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
