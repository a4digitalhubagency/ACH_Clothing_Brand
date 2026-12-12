import type { Metadata } from "next";
import { Suspense } from "react";

import { requireAdmin } from "@/features/admin/auth";
import { getStock, LOW } from "@/features/admin/stock";
import { RowSkeleton } from "@/features/admin/ui/bits";
import { StockBoard } from "@/features/admin/ui/stock-board";

export const metadata: Metadata = { title: "Stock" };

export default function StockPage() {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="display text-[clamp(40px,7vw,60px)] leading-[0.95]">Stock</h1>
      <Suspense fallback={<RowSkeleton count={6} />}>
        <Stock />
      </Suspense>
    </div>
  );
}

async function Stock() {
  await requireAdmin();
  const products = await getStock();
  const sizes = products.flatMap((p) => p.sizes);
  const out = sizes.filter((s) => s.stock === 0).length;
  const low = sizes.filter((s) => s.stock > 0 && s.stock <= LOW).length;
  const waiting = sizes.reduce((a, s) => a + s.waiting, 0);
  const parts = [
    out && `${out} ${out === 1 ? "size" : "sizes"} sold out`,
    low && `${low} running low`,
    waiting && `${waiting} ${waiting === 1 ? "person" : "people"} waiting`,
  ].filter(Boolean);

  return (
    <>
      <p className="-mt-4 text-[15px] text-stone">{parts.length ? `${parts.join(" · ")}.` : "Every size is in stock."} Tap a piece to restock it.</p>
      <StockBoard products={products} />
    </>
  );
}
