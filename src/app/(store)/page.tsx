import { SectionHead } from "@/components/ui/section-head";
import { ShopTheSet } from "@/features/catalog/components/shop-the-set";
import { getCatalog, getCategories, getLooks } from "@/features/catalog/repo";
import { Hero } from "@/features/home/hero";
import { Manifesto } from "@/features/home/manifesto";
import { Rack } from "@/features/home/rack";
import { Services } from "@/features/home/services";
import { TechDrawing } from "@/features/home/tech-drawing";
import { TilePair, type Tile } from "@/features/home/tiles";

// Tonal grounds behind contained product shots, as a studio would light them.
const TONES = ["bg-[#ebe5d9]", "bg-[#e2dacb]"];

export default async function HomePage() {
  const [products, looks, categories] = await Promise.all([getCatalog(), getLooks(), getCategories()]);
  // Field notes needs a piece with drawn callouts; New in leads with the newest two.
  const featured = products.find((p) => p.callouts.length > 0);
  const newIn = [...products].sort((a, b) => b.releasedAt.localeCompare(a.releasedAt)).slice(0, 2);

  const newTiles = newIn.map(
    (p, i): Tile => ({
      href: `/products/${p.slug}`,
      title: p.name,
      cta: "Shop now",
      image: { src: p.images[0].src, alt: p.images[0].alt },
      tone: TONES[i % 2],
    }),
  );

  // Only categories with something in them; the campaign image leads, a
  // garment on ink follows. If only one category is stocked, the second tile
  // is the whole shop.
  const stocked = categories.filter((c) => products.some((p) => p.category === c.slug));
  const flat = products.find((p) => p.slug !== newIn[0]?.slug && p.slug !== newIn[1]?.slug) ?? products[0];
  const categoryTiles: Tile[] = [
    ...stocked.slice(0, 1).map((c): Tile => ({
      href: `/shop/${c.slug}`,
      title: c.name,
      cta: "Discover",
      image: { src: "/images/campaign/hero-mobile.webp", alt: "", fit: "cover" },
    })),
    stocked[1]
      ? { href: `/shop/${stocked[1].slug}`, title: stocked[1].name, cta: "Discover", image: { src: flat.images[0].src, alt: "" }, tone: "bg-ink" }
      : { href: "/shop", title: "Everything", cta: "Shop all", image: { src: flat.images[0].src, alt: flat.images[0].alt }, tone: "bg-ink" },
  ];

  return (
    <>
      <Hero />

      {newTiles.length === 2 && (
        <section aria-labelledby="new-title" className="bg-sand pt-24 lg:pt-32">
          <SectionHead id="new-title" kicker="New in" title="The Cactus Issue" className="mb-14" />
          <TilePair tiles={newTiles as [Tile, Tile]} />
        </section>
      )}

      <Rack products={products} />

      {featured && <TechDrawing product={featured} />}

      {looks.length > 0 && (
        <div id="look" className="scroll-mt-[72px]">
          <ShopTheSet looks={looks} products={products} tone="light" />
        </div>
      )}

      {categoryTiles.length === 2 && (
        <section aria-labelledby="cat-title" className="border-t border-ink/10 bg-sand pt-24 lg:pt-32">
          <SectionHead id="cat-title" kicker="Shop by" title={stocked.length > 1 ? "Category" : "Department"} className="mb-14" />
          <TilePair tiles={categoryTiles as [Tile, Tile]} />
        </section>
      )}

      <Manifesto />
      <Services />
    </>
  );
}
