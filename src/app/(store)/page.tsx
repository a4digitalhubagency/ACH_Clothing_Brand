import Image from "next/image";
import Link from "next/link";

import { ArrowRight } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { ShopTheSet } from "@/features/catalog/components/shop-the-set";
import { getCatalog, getCategories, getLooks } from "@/features/catalog/repo";
import { Hero } from "@/features/home/hero";
import { Manifesto } from "@/features/home/manifesto";
import { Rack } from "@/features/home/rack";
import { TechDrawing } from "@/features/home/tech-drawing";

export default async function HomePage() {
  const [products, looks, categories] = await Promise.all([getCatalog(), getLooks(), getCategories()]);
  // Field notes needs a piece with drawn callouts.
  const featured = products.find((p) => p.callouts.length > 0);

  return (
    <>
      <Hero />

      <Rack products={products} />

      {featured && <TechDrawing product={featured} />}

      {looks.length > 0 && (
        <div id="look" className="scroll-mt-[72px]">
          <ShopTheSet looks={looks} products={products} />
        </div>
      )}

      {/* Shop by category */}
      <section className="container-page grid gap-6 py-24 md:grid-cols-2 lg:py-32">
        {categories.map((c, i) => (
          <Reveal key={c.slug} delay={i * 0.08}>
            <Link
              href={`/shop/${c.slug}`}
              className="group relative flex aspect-[5/4] flex-col justify-end overflow-hidden bg-sand-2 p-8 lg:p-12"
            >
              {c.slug === "clothing" ? (
                <Image
                  src="/images/products/trouser-side.png"
                  alt=""
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-contain object-right p-[6%] transition-transform duration-1000 ease-out-expo group-hover:scale-105"
                />
              ) : (
                <Image
                  src="/brand/coin.png"
                  alt=""
                  width={260}
                  height={260}
                  className="absolute right-[8%] top-1/2 w-[38%] -translate-y-1/2 grayscale transition-transform duration-1000 ease-out-expo group-hover:rotate-[24deg]"
                />
              )}
              <div className="relative">
                <p className="eyebrow text-stone">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="display mt-3 text-[clamp(44px,5vw,80px)]">{c.name}</h3>
                <p className="mt-3 flex items-center gap-3 text-[14px] text-stone">
                  {c.blurb}
                  <ArrowRight className="transition-transform duration-500 group-hover:translate-x-1" />
                </p>
              </div>
            </Link>
          </Reveal>
        ))}
      </section>

      <Manifesto />
    </>
  );
}
