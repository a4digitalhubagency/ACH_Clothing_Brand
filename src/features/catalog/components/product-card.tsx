"use client";

import Image from "next/image";
import Link from "next/link";

import { useCart } from "@/features/cart/cart-context";
import { Price } from "@/features/currency/currency-context";
import { cn } from "@/lib/cn";

import type { Product } from "../types";

export function ProductCard({ product, priority = false, className }: { product: Product; priority?: boolean; className?: string }) {
  const { add, open } = useCart();
  const [front, back] = product.images;
  const soldOut = product.variants.every((v) => v.stock === 0);

  return (
    <article className={cn("group relative flex flex-col gap-4", className)}>
      <div className="relative aspect-[4/5] overflow-hidden bg-sand-2">
        <Link href={`/products/${product.slug}`} className="absolute inset-0 z-10" aria-label={product.name} />
        <Image
          src={front.src}
          alt={front.alt}
          fill
          priority={priority}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-contain p-[8%] transition-[opacity,transform] duration-700 ease-out-expo group-hover:scale-[1.03] [@media(hover:hover)]:group-hover:opacity-0"
        />
        {back && (
          <Image
            src={back.src}
            alt=""
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="scale-[1.03] object-contain p-[8%] opacity-0 transition-[opacity,transform] duration-700 ease-out-expo [@media(hover:hover)]:group-hover:scale-100 [@media(hover:hover)]:group-hover:opacity-100"
          />
        )}
        <div className="pointer-events-none absolute left-4 top-4 z-20 flex gap-2">
          {product.isNew && <span className="eyebrow bg-ink px-2 py-1.5 text-[10px] text-sand">New</span>}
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
                  onClick={() => {
                    add({ sku: v.sku, slug: product.slug, size: v.size, qty: 1 });
                    open();
                  }}
                  aria-label={`Add ${product.name}, size ${v.size}, to bag`}
                  className="h-9 border border-ink/15 text-[12px] transition-colors hover:border-ink hover:bg-ink hover:text-sand disabled:text-ink/25 disabled:line-through"
                >
                  {v.size}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-[15px] font-medium">
            <Link href={`/products/${product.slug}`} className="hover:underline hover:underline-offset-4">
              {product.name}
            </Link>
          </h3>
          <p className="mt-1 text-[13px] text-stone">{product.tagline}</p>
          <span className="mt-2 inline-flex items-center gap-2 text-[12px] text-stone">
            <span className="size-2.5 rounded-full ring-1 ring-ink/20" style={{ background: product.colour.swatch }} />
            {product.colour.name}
          </span>
        </div>
        <Price price={product.price} className="font-mono text-[14px]" />
      </div>
    </article>
  );
}
