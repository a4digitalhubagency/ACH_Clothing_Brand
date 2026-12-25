import { SectionHead } from "@/components/ui/section-head";
import { getCatalog, getCategories } from "@/features/catalog/repo";
import { Hero } from "@/features/home/hero";
import { Manifesto } from "@/features/home/manifesto";
import { Rack } from "@/features/home/rack";
import { Services } from "@/features/home/services";
import { StockingUp } from "@/features/home/stocking-up";
import { TechDrawing } from "@/features/home/tech-drawing";
import { TilePair, type Tile } from "@/features/home/tiles";

// Tonal grounds behind contained product shots, as a studio would light them.
const TONES = ["bg-sand-2", "bg-sand-3"];

export default async function HomePage() {
  const [products, categories] = await Promise.all([getCatalog(), getCategories()]);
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
  const categoryTiles: Tile[] = !flat ? [] : [
    ...stocked.slice(0, 1).map((c): Tile => ({
      href: `/shop/${c.slug}`,
      title: c.name,
      cta: "Discover",
      image: { src: "/images/campaign/hero-mobile.webp", alt: "", fit: "cover" },
    })),
    stocked[1]
      ? { href: `/shop/${stocked[1].slug}`, title: stocked[1].name, cta: "Discover", image: { src: flat.images[0].src, alt: "" }, tone: "bg-sand-3" }
      : { href: "/shop", title: "Everything", cta: "Shop all", image: { src: flat.images[0].src, alt: flat.images[0].alt }, tone: "bg-sand-3" },
  ];

  return (
    <>
      <Hero />

      {products.length === 0 && <StockingUp id="stocking-title" />}

      {newTiles.length === 2 && (
        <section id="new-in" aria-labelledby="new-title" className="scroll-mt-[72px] bg-sand pt-16 lg:pt-32">
          <SectionHead id="new-title" kicker="New in" title="Just landed" className="mb-10 lg:mb-14" />
          <TilePair tiles={newTiles as [Tile, Tile]} />
        </section>
      )}

      {products.length > 0 && <Rack products={products} />}

      {featured && <TechDrawing product={featured} />}

      {categoryTiles.length === 2 && (
        <section aria-labelledby="cat-title" className="border-t border-ink/10 bg-sand pt-16 lg:pt-32">
          <SectionHead id="cat-title" kicker="Shop by" title={stocked.length > 1 ? "Category" : "Department"} className="mb-10 lg:mb-14" />
          <TilePair tiles={categoryTiles as [Tile, Tile]} />
        </section>
      )}

      <Manifesto />
      <Services />
    </>
  );
}
