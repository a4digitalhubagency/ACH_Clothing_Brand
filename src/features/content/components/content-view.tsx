import { notFound } from "next/navigation";

import { ChevronDown } from "@/components/ui/icons";
import { Reveal } from "@/components/ui/reveal";

import { getPage } from "../pages";

export function ContentView({ slug }: { slug: string }) {
  const content = getPage(slug);
  if (!content) notFound();

  return (
    <div className="container-page pb-28 pt-[140px] lg:pt-[180px]">
      <Reveal>
        <h1 className="display text-[clamp(56px,9vw,140px)]">{content.title}</h1>
        <p className="mt-6 max-w-2xl text-[18px] leading-relaxed text-stone">{content.intro}</p>
      </Reveal>

      {content.sections && (
        <div className="mt-20 grid gap-x-16 gap-y-12 border-t border-ink/10 pt-12 md:grid-cols-2">
          {content.sections.map((s, i) => (
            <Reveal key={s.heading} delay={i * 0.06}>
              <p className="eyebrow text-stone">{String(i + 1).padStart(2, "0")}</p>
              <h2 className="display mt-3 text-[36px]">{s.heading}</h2>
              <Body text={s.body} />
            </Reveal>
          ))}
        </div>
      )}

      {content.faqs && (
        <div className="mt-20 max-w-3xl border-t border-ink/10">
          {content.faqs.map((f) => (
            <details key={f.q} className="group border-b border-ink/10">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 text-[18px] [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown className="size-4 shrink-0 transition-transform duration-300 group-open:rotate-180" />
              </summary>
              <p className="pb-6 text-[16px] leading-relaxed text-ink/75">{f.a}</p>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}

/** A blank line starts a paragraph; a block of "- " lines is a list. */
function Body({ text }: { text: string }) {
  return (
    <div className="mt-3 flex max-w-lg flex-col gap-4 text-[16px] leading-relaxed text-ink/80">
      {text.split("\n\n").map((block, i) => {
        const lines = block.split("\n");
        return lines.every((l) => l.startsWith("- ")) ? (
          <ul key={i} className="flex flex-col gap-1.5">
            {lines.map((l) => (
              <li key={l} className="flex gap-3">
                <span aria-hidden="true" className="mt-[0.7em] h-px w-3 shrink-0 bg-chocolate/40" />
                {l.slice(2)}
              </li>
            ))}
          </ul>
        ) : (
          <p key={i}>{block}</p>
        );
      })}
    </div>
  );
}
