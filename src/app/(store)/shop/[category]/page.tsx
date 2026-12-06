import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ShopView, ShopViewSkeleton } from "@/features/catalog/components/shop-view";
import { CATEGORIES, getCategory } from "@/features/catalog/queries";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/shop/[category]">): Promise<Metadata> {
  const { category } = await params;
  return { title: getCategory(category)?.name ?? "Shop" };
}

// The page itself stays synchronous: params are URL data, and reading them
// outside Suspense would tie the prefetched shell to one category's URL.
export default function CategoryPage({ params, searchParams }: PageProps<"/shop/[category]">) {
  return (
    <Suspense fallback={<ShopViewSkeleton />}>
      <Category params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Category({ params, searchParams }: Pick<PageProps<"/shop/[category]">, "params" | "searchParams">) {
  const { category } = await params;
  const meta = getCategory(category);
  if (!meta) notFound();
  return <ShopView category={meta.slug} searchParams={searchParams} />;
}
