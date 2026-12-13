import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { requireAdmin } from "@/features/admin/auth";
import { getAdminCategories, getEditableProduct } from "@/features/admin/products";
import { RowSkeleton } from "@/features/admin/ui/bits";
import { ProductForm } from "@/features/admin/ui/product-form";

export const metadata: Metadata = { title: "Product" };

export default function ProductPage({ params }: PageProps<"/admin/products/[id]">) {
  return (
    <div className="flex flex-col gap-8">
      <Link href="/admin/products" className="-my-2 inline-flex min-h-11 items-center gap-2 self-start text-[13px] text-stone hover:text-ink">
        <span aria-hidden>←</span> Products
      </Link>
      <Suspense fallback={<RowSkeleton count={4} />}>
        <Editor params={params} />
      </Suspense>
    </div>
  );
}

async function Editor({ params }: Pick<PageProps<"/admin/products/[id]">, "params">) {
  await requireAdmin();
  const { id } = await params;
  const [product, categories] = await Promise.all([id === "new" ? null : getEditableProduct(id), getAdminCategories()]);
  if (id !== "new" && !product) notFound();

  return (
    <>
      <header>
        <h1 className="display text-[clamp(40px,7vw,60px)] leading-[0.95]">{product ? product.name : "New product"}</h1>
        {product?.status === "ACTIVE" && (
          <a href={`/products/${product.slug}`} target="_blank" className="mt-3 inline-flex min-h-11 items-center text-[13px] text-stone underline underline-offset-4">
            View in the store
          </a>
        )}
      </header>
      <ProductForm key={product?.id ?? "new"} product={product} categories={categories} />
    </>
  );
}
