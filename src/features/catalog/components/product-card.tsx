"use client";

import Image from "next/image";
import Link from "next/link";

import { useCart } from "@/features/cart/cart-context";
import { flyToBag } from "@/features/cart/fly-to-bag";
import { Price } from "@/features/currency/currency-context";
import { cn } from "@/lib/cn";

import type { Product } from "../types";

/** showNew: pass false when every piece in view is new, so the badge still means something. */
export function ProductCard({
  product,
  priority = false,
  showNew = true,
  className,
}: {
  product: Product;
  priority?: boolean;
  showNew?: boolean;
  className?: string;
}) {
  const { add, open } = useCart();
  const [front, back] = product.images;
  const soldOut = product.variants.every((v) => v.stock === 0);

  return (
    <article className={cn("group relative flex flex-col gap-3 sm:gap-4", className)}>
      <div className="relative aspect-[4/5] overflow-hidden bg-sand-2">
        <Link href={`/products/${product.slug}`} className="absolute inset-0 z-10" aria-label={product.name} />
        <Image
          src={front.src}
          alt={front.alt}
          fill
          loading={priority ? "eager" : undefined}
          fetchPriority={priority ? "high" : undefined}
          sizes="(min-width: 1024px) 33vw, 50vw"
          className="object-contain p-[8%] transition-[opacity,transform] duration-700 ease-out-expo group-hover:scale-[1.03] [@media(hover:hover)]:group-hover:opacity-0"
        />
        {back && (
          <Image
            src={back.src}
            alt=""
            fill
            sizes="(min-width: 1024px) 33vw, 50vw"
            className="scale-[1.03] object-contain p-[8%] opacity-0 transition-[opacity,transform] duration-700 ease-out-expo [@media(hover:hover)]:group-hover:scale-100 [@media(hover:hover)]:group-hover:opacity-100"
          />
        )}
        <div className="pointer-events-none absolute left-2.5 top-2.5 z-20 flex gap-2 sm:left-4 sm:top-4">
          {showNew && product.isNew && <span className="eyebrow bg-verdigris-deep px-2 py-1.5 text-[10px] text-white">New</span>}
          {soldOut && <span className="eyebrow bg-sand px-2 py-1.5 text-[10px] text-ink">Sold out</span>}
        </div>

        {/* Quick add: pointer devices only; touch users go to the product page. */}
        {!soldOut && (
          <div className="absolute inset-x-3 bottom-3 z-20 hidden translate-y-[calc(100%+12px)] bg-sand/95 p-3 backdrop-blur-sm transition-transform duration-500 ease-out-expo focus-within:translate-y-0 group-hover:translate-y-0 [@media(hover:hover)]:block">
            <p className="eyebrow mb-2 text-[10px] text-stone">Quick add</p>
            <div className="grid grid-cols-5 gap-1.5">
              {product.variants.map((v) => (
                <button
                  key={v.sku}
                  disabled={v.stock === 0}
                  onClick={(e) => {
                    const card = e.currentTarget.closest("article");
                    void flyToBag({ image: card?.querySelector("img") ?? null, from: e.currentTarget }).then(() => {
                      add({ sku: v.sku, slug: product.slug, size: v.size, qty: 1 });
                      setTimeout(open, 260);
                    });
                  }}
                  aria-label={`Add ${product.name}, size ${v.size}, to bag`}
                  className="h-9 border border-ink/15 text-[12px] transition-colors hover:border-ink hover:bg-chocolate hover:text-sand disabled:text-ink/25 disabled:line-through"
                >
                  {v.size}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div>
          <h3 className="text-[14px] font-medium sm:text-[15px]">
            <Link href={`/products/${product.slug}`} className="hover:underline hover:underline-offset-4">
              {product.name}
            </Link>
          </h3>
          <p className="mt-1 hidden text-[13px] text-stone sm:block">{product.tagline}</p>
          <span className="mt-2 hidden items-center gap-2 text-[12px] text-stone sm:inline-flex">
            <span className="size-2.5 rounded-full ring-1 ring-ink/20" style={{ background: product.colour.swatch }} />
            {product.colour.name}
          </span>
        </div>
        <Price price={product.price} className="font-mono text-[13px] sm:text-[14px]" />
      </div>
    </article>
  );
}
