import { Reveal } from "@/components/ui/reveal";
import { JoinListLink } from "@/features/newsletter/join-list-link";

/**
 * The store before the first products are in: a reason to come back rather
 * than an empty grid. The list (in the footer) is the one useful thing to do yet.
 */
/** `boxed`: a block inside a page's own container (the shop), not a full-width band. */
export function StockingUp({ id, boxed = false }: { id: string; boxed?: boolean }) {
  return (
    <section aria-labelledby={id} className="relative overflow-hidden bg-chocolate text-sand">
      <div
        className={
          boxed
            ? "grid gap-10 px-6 py-16 sm:px-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-end lg:gap-16 lg:py-20"
            : "container-page grid gap-12 py-24 lg:grid-cols-[1.1fr_0.9fr] lg:items-end lg:gap-24 lg:py-36"
        }
      >
        <Reveal>
          <p className="eyebrow text-verdigris">The first drop</p>
          <h2 id={id} className={`display mt-6 leading-[0.95] ${boxed ? "text-[clamp(40px,5vw,72px)]" : "text-[clamp(44px,7vw,104px)]"}`}>
            The rails are being dressed.
          </h2>
          <p className="mt-6 max-w-md text-[16px] leading-relaxed text-mist">
            The first pieces are on their way. Join the list and you’ll hear the moment they land, before anyone else.
          </p>
        </Reveal>
        <Reveal delay={0.1} className="lg:justify-self-end">
          <JoinListLink />
        </Reveal>
      </div>
    </section>
  );
}
