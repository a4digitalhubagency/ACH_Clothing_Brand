import Link from "next/link";
import { Suspense } from "react";

import { ArrowRight, ButtonLink } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { StockingUp } from "@/features/home/stocking-up";
import { CURRENCIES, type Currency } from "@/lib/money";

import { filterProducts, getColours, SORTS } from "../queries";
import { getCatalog, getCategories } from "../repo";
import type { CategorySlug, SortKey } from "../types";
import { ProductCard } from "./product-card";
import { ShopFilters } from "./shop-filters";

type SP = Promise<Record<string, string | string[] | undefined>>;

const list = (v: string | string[] | undefined) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export async function ShopView({ category, searchParams }: { category?: CategorySlug; searchParams: SP }) {
  const [allCategories, catalog] = await Promise.all([getCategories(), getCatalog()]);
  const meta = allCategories.find((c) => c.slug === category);
  // A tab for an empty category is a dead end; show it once it has stock.
  const categories = allCategories.filter((c) => c.slug === category || catalog.some((p) => p.category === c.slug));

  return (
    <div className="pt-[72px]">
      <header className="container-page pb-8 pt-10 sm:pb-10 sm:pt-16 lg:pt-24">
        <nav aria-label="Breadcrumb" className="eyebrow mb-6 hidden gap-2 text-[10px] text-stone sm:flex">
          <Link href="/" className="hover:text-ink">Home</Link>/
          {meta ? (
            <>
              <Link href="/shop" className="hover:text-ink">Shop</Link>/<span className="text-ink">{meta.name}</span>
            </>
          ) : (
            <span className="text-ink">Shop</span>
          )}
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-6 sm:gap-8">
          <h1 className="display text-[clamp(56px,9vw,140px)]">{meta?.name ?? "Shop all"}</h1>
          {/* Nothing stocked yet: no tabs to choose between. */}
          {catalog.length > 0 && (
            <nav aria-label="Categories" className="flex gap-2">
              <CategoryTab href="/shop" active={!category}>All</CategoryTab>
              {categories.map((c) => (
                <CategoryTab key={c.slug} href={`/shop/${c.slug}`} active={category === c.slug}>
                  {c.name}
                </CategoryTab>
              ))}
            </nav>
          )}
        </div>
        {meta && <p className="mt-4 max-w-md text-[15px] text-stone">{meta.blurb}</p>}
      </header>

      <div className="container-page pb-28">
        <Suspense fallback={<GridSkeleton />}>
          <Results category={category} searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function Results({ category, searchParams }: { category?: CategorySlug; searchParams: SP }) {
  const sp = await searchParams;
  const cur = one(sp.cur);
  const currency: Currency = (CURRENCIES as readonly string[]).includes(cur ?? "") ? (cur as Currency) : "USD";
  const sortParam = one(sp.sort);
  const sort: SortKey = SORTS.some((s) => s.key === sortParam) ? (sortParam as SortKey) : "featured";
  const max = Number(one(sp.max));

  const catalog = await getCatalog();
  const results = filterProducts(catalog, {
    category,
    sizes: list(sp.size),
    colours: list(sp.colour),
    newOnly: one(sp.new) === "1",
    maxPrice: Number.isFinite(max) && max > 0 ? max : undefined,
    sort,
    currency,
  });
  const filtered = ["size", "colour", "new", "max"].some((k) => sp[k] != null);
  const categoryEmpty = filterProducts(catalog, { category, sizes: [], colours: [], newOnly: false, sort, currency }).length === 0;

  return (
    <>
      {!categoryEmpty && <ShopFilters colours={getColours(catalog)} resultCount={results.length} />}
      {results.length > 0 ? (
        <>
        {/* Screen readers navigate by headings: the product names are h3s under this. */}
        <h2 className="sr-only">Pieces</h2>
        <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 sm:mt-10 sm:gap-x-6 sm:gap-y-14 lg:grid-cols-3">
          {results.map((p, i) => (
            <Reveal key={p.slug} delay={i * 0.06}>
              <ProductCard product={p} priority={i < 2} showNew={catalog.some((c) => !c.isNew)} />
            </Reveal>
          ))}
        </div>
        </>
      ) : (
        catalog.length === 0 ? (
          <div className="mt-10">
            <StockingUp id="shop-stocking-title" boxed />
          </div>
        ) : (
          <EmptyState filtered={filtered && !categoryEmpty} category={category} />
        )
      )}
    </>
  );
}

function EmptyState({ filtered, category }: { filtered: boolean; category?: CategorySlug }) {
  return (
    <div className="mt-10 flex flex-col items-center gap-6 bg-sand-2 px-6 py-24 text-center">
      {filtered ? (
        <>
          <p className="display text-[40px]">Nothing matches those filters.</p>
          <p className="max-w-sm text-[15px] text-stone">Try a different size or price, or clear the filters to see everything.</p>
          <ButtonLink href={category ? `/shop/${category}` : "/shop"} variant="outline">
            Clear filters
          </ButtonLink>
        </>
      ) : (
        <>
          <p className="display text-[40px]">First pieces landing soon.</p>
          <p className="max-w-sm text-[15px] text-stone">
            Nothing here yet. Join the list in the footer and we’ll tell you the moment they drop.
          </p>
          <ButtonLink href="/shop/clothing">
            Shop clothing <ArrowRight />
          </ButtonLink>
        </>
      )}
    </div>
  );
}

function CategoryTab({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className="inline-flex h-11 items-center border border-ink/15 px-4 text-[13px] transition-colors hover:border-ink aria-[current=page]:border-ink aria-[current=page]:bg-chocolate aria-[current=page]:text-sand"
    >
      {children}
    </Link>
  );
}

/** Whole-page placeholder, for routes that must read params before ShopView. */
export function ShopViewSkeleton() {
  return (
    <div className="pt-[72px]" aria-busy="true">
      <div className="container-page pb-10 pt-16 lg:pt-24">
        <div className="mb-6 h-3 w-32 animate-pulse bg-sand-2" />
        <div className="h-[clamp(56px,9vw,140px)] w-2/3 max-w-[520px] animate-pulse bg-sand-2" />
      </div>
      <div className="container-page pb-28">
        <GridSkeleton />
      </div>
    </div>
  );
}

function GridSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="h-[73px] border-y border-ink/10" />
      <div className="mt-10 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="flex flex-col gap-4">
            <div className="aspect-[4/5] animate-pulse bg-sand-2" />
            <div className="h-4 w-1/2 animate-pulse bg-sand-2" />
            <div className="h-3 w-1/3 animate-pulse bg-sand-2" />
          </div>
        ))}
      </div>
    </div>
  );
}
