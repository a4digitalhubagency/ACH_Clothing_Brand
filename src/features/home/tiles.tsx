import Image from "next/image";
import Link from "next/link";

import { Reveal } from "@/components/ui/reveal";
import { cn } from "@/lib/cn";

export type Tile = {
  href: string;
  title: string;
  cta: string;
  image: { src: string; alt: string; fit?: "contain" | "cover" };
  /** Background behind a contained image */
  tone?: string;
};

/**
 * Two images edge to edge, no gutter, caption centred beneath each: the
 * department-store window. Side by side on phones too, so the pair reads as one
 * window instead of two screens of scrolling.
 */
export function TilePair({ tiles, priority = false }: { tiles: [Tile, Tile]; priority?: boolean }) {
  return (
    <div className="grid grid-cols-2">
      {tiles.map((t, i) => (
        <Reveal key={t.href + t.title} delay={i * 0.08}>
          <Link href={t.href} className="group block">
            <div className={cn("relative aspect-[4/5] overflow-hidden", t.tone ?? "bg-sand-2")}>
              <Image
                src={t.image.src}
                alt={t.image.alt}
                fill
                loading={priority ? "eager" : undefined}
                sizes="50vw"
                className={cn(
                  "transition-transform duration-[1400ms] ease-out-expo group-hover:scale-[1.035]",
                  t.image.fit === "cover" ? "object-cover" : "object-contain p-[10%] md:p-[14%]",
                )}
              />
            </div>
            <div className="flex flex-col items-center gap-2 px-3 pb-12 pt-4 text-center md:px-6 md:pb-20 md:pt-6">
              <h3 className="display text-[clamp(19px,2.2vw,32px)] leading-tight">{t.title}</h3>
              <span className="eyebrow relative py-1 text-[10px] after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:bg-current after:transition-transform after:duration-500 after:ease-out-expo group-hover:after:origin-right group-hover:after:scale-x-0">
                {t.cta}
              </span>
            </div>
          </Link>
        </Reveal>
      ))}
    </div>
  );
}
