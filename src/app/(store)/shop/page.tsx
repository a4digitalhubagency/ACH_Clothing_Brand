import type { Metadata } from "next";

import { ShopView } from "@/features/catalog/components/shop-view";

export const metadata: Metadata = { title: "Shop" };

export default function ShopPage({ searchParams }: PageProps<"/shop">) {
  return <ShopView searchParams={searchParams} />;
}
