"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { getImageProps } from "next/image";
import Link from "next/link";
import { useRef } from "react";

import { ArrowRight, buttonClass } from "@/components/ui/button";

import { campaign } from "./campaign";


/**
 * Full-bleed campaign hero. The photograph eases in from a slight zoom on
 * load, then drifts and darkens as you scroll past it; the header sits over it
 * in light type. Copy stays short and centred at the foot of the frame.
 */
export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imageY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const imageScale = useTransform(scrollYProgress, [0, 1], [1, 1.08]);
  const veil = useTransform(scrollYProgress, [0, 0.8], [0, 0.55]);
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -60]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);

  const words = campaign.title.split(" ");

  return (
    <section ref={ref} aria-label="Campaign" className="relative isolate h-[100svh] min-h-[560px] overflow-hidden bg-chocolate text-sand">
      {/* Photograph */}
      <motion.div className="absolute inset-0 -z-10" style={reduce ? undefined : { y: imageY, scale: imageScale }}>
        <div className="hero-settle absolute inset-0">{campaign.image ? <CampaignPicture /> : <PatinaField />}</div>
      </motion.div>

      {/* Legibility: a soft fall-off at the top for the header and at the foot for the copy */}
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-chocolate/55 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[62%] bg-gradient-to-t from-chocolate/90 via-chocolate/40 to-transparent md:h-[55%] md:from-chocolate/80 md:via-chocolate/30" />
      <motion.div className="pointer-events-none absolute inset-0 -z-10 bg-chocolate" style={{ opacity: reduce ? 0 : veil }} />

      <motion.div
        style={reduce ? undefined : { y: copyY, opacity: copyOpacity }}
        className="container-page absolute inset-x-0 bottom-0 flex flex-col items-center pb-[max(56px,9vh)] text-center"
      >
        <p className="hero-fade eyebrow text-[10px] text-sand/80" style={{ "--d": "0.3s" } as React.CSSProperties}>
          {campaign.eyebrow}
        </p>
        <h1 className="display mt-5 text-[clamp(48px,8vw,132px)] leading-[0.92]">
          {words.map((w, i) => (
            <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
              <span className="hero-rise inline-block" style={{ "--d": `${0.4 + i * 0.08}s` } as React.CSSProperties}>
                {w}
                {i < words.length - 1 && " "}
              </span>
            </span>
          ))}
        </h1>
        {campaign.line && (
          <p className="hero-fade mt-5 max-w-md text-[15px] leading-relaxed text-sand/85" style={{ "--d": "0.7s" } as React.CSSProperties}>
            {campaign.line}
          </p>
        )}
        <nav
          aria-label="Campaign"
          className="hero-fade mt-8 flex flex-wrap items-center justify-center gap-x-10 gap-y-4"
          style={{ "--d": "0.9s" } as React.CSSProperties}
        >
          {campaign.links.map((l, i) => i === 0 ? (
            <Link key={l.href} href={l.href} className={buttonClass("solid", "lg")}>
              {l.label} <ArrowRight />
            </Link>
          ) : (
            <Link
              key={l.href}
              href={l.href}
              className="eyebrow tap-44 relative py-2 text-[11px] after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:bg-current after:transition-transform after:duration-500 after:ease-out-expo hover:after:origin-right hover:after:scale-x-0"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </motion.div>
    </section>
  );
}

/** Art-directed <picture>: portrait crop on phones when one is provided. */
function CampaignPicture() {
  const image = campaign.image!;
  const common = { alt: image.alt, sizes: "100vw", loading: "eager", fetchPriority: "high" } as const;
  const {
    props: { srcSet: desktop, ...rest },
  } = getImageProps({ ...common, ...image.desktop, quality: 82 });
  const mobile = image.mobile ? getImageProps({ ...common, ...image.mobile, quality: 78 }).props.srcSet : undefined;

  return (
    <picture>
      {mobile && <source media="(max-width: 767px)" srcSet={mobile} />}
      <source media="(min-width: 768px)" srcSet={desktop} />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- alt comes from getImageProps */}
      <img {...rest} className="h-full w-full object-cover" style={{ objectPosition: image.focus ?? "50% 35%" }} />
    </picture>
  );
}

/** Until there's a photograph: deep patina with a low key light and grain. */
function PatinaField() {
  return (
    <div className="absolute inset-0 bg-chocolate">
      <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_38%,rgb(47_93_78/0.55),transparent_70%),radial-gradient(50%_40%_at_80%_90%,rgb(199_204_200/0.08),transparent_70%)]" />
      <div className="grain absolute inset-0 opacity-[0.1] mix-blend-overlay" />
    </div>
  );
}
