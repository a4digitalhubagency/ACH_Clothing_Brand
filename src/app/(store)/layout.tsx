import { Suspense } from "react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { CartProvider } from "@/features/cart/cart-context";
import { CartDrawer } from "@/features/cart/cart-drawer";
import { getCatalog } from "@/features/catalog/repo";
import { CurrencyProvider } from "@/features/currency/currency-context";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  // Cached, so this is part of the static shell. The bag needs it to show
  // names, prices and stock for the SKUs it holds.
  const catalog = await getCatalog();
  return (
    <CurrencyProvider>
      <CartProvider catalog={catalog}>
        <a
          href="#main"
          className="fixed left-4 top-4 z-[60] -translate-y-24 bg-ink px-4 py-3 text-sm text-sand focus:translate-y-0"
        >
          Skip to content
        </a>
        {/* The header reads the pathname, which is runtime data on dynamic
            routes; the fallback is the same bar without the active states. */}
        <Suspense
          fallback={
            <div className="fixed inset-x-0 top-0 z-40 border-b border-ink/10 bg-sand">
              <div className="container-page flex h-[72px] items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- static fallback, same file the header preloads */}
                <img src="/brand/coin.png" alt="" width={36} height={36} className="size-9 rounded-full" />
                <span className="display text-[26px] leading-none tracking-[0.22em]">ACH</span>
              </div>
            </div>
          }
        >
          <SiteHeader />
        </Suspense>
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter />
        <CartDrawer />
        <p className="pointer-events-none fixed bottom-3 left-3 z-30 hidden sm:block bg-ink/85 px-2.5 py-1.5 font-mono text-[10px] tracking-[0.14em] text-sand/80">
          PREVIEW · SAMPLE PRICES
        </p>
      </CartProvider>
    </CurrencyProvider>
  );
}
