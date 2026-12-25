import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { requireAdmin } from "@/features/admin/auth";
import { getStock, LOW } from "@/features/admin/stock";
import { RowSkeleton } from "@/features/admin/ui/bits";
import { StockBoard } from "@/features/admin/ui/stock-board";

export const metadata: Metadata = { title: "Products" };

export default function ProductsPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-end justify-between gap-4">
        <h1 className="display text-[clamp(40px,7vw,60px)] leading-[0.95]">Products</h1>
        <Link href="/admin/products/new" className="flex h-11 items-center bg-chocolate px-4 text-[14px] font-medium text-sand">
          New product
        </Link>
      </div>
      <Suspense fallback={<RowSkeleton count={6} />}>
        <Products />
      </Suspense>
    </div>
  );
}

async function Products() {
  await requireAdmin();
  const products = await getStock();
  const sizes = products.flatMap((p) => p.sizes);
  const out = sizes.filter((s) => s.stock === 0).length;
  const low = sizes.filter((s) => s.stock > 0 && s.stock <= LOW).length;
  const parts = [out && `${out} ${out === 1 ? "size" : "sizes"} sold out`, low && `${low} running low`].filter(Boolean);

  if (products.length === 0)
    return <p className="-mt-4 text-[15px] text-stone">No products yet. Add the first one and it appears in the store when you set it live.</p>;

  return (
    <>
      <p className="-mt-4 text-[15px] text-stone">{parts.length ? `${parts.join(" · ")}.` : "Every size is in stock."} Tap a piece to change its stock.</p>
      <StockBoard products={products} />
    </>
  );
}
