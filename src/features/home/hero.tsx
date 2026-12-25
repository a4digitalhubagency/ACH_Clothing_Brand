"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { getImageProps } from "next/image";
import Link from "next/link";
import { useRef } from "react";

import { campaign } from "./campaign";
import { EASE } from "@/lib/motion";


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
    <section ref={ref} aria-label="Campaign" className="relative isolate h-[100svh] min-h-[560px] overflow-hidden bg-ink text-sand">
      {/* Photograph */}
      <motion.div className="absolute inset-0 -z-10" style={reduce ? undefined : { y: imageY, scale: imageScale }}>
        <motion.div
          className="absolute inset-0"
          initial={reduce ? false : { scale: 1.12, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 2.4, ease: EASE }}
        >
          {campaign.image ? <CampaignPicture /> : <PatinaField />}
        </motion.div>
      </motion.div>

      {/* Legibility: a soft fall-off at the top for the header and at the foot for the copy */}
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-black/45 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[62%] bg-gradient-to-t from-black/85 via-black/35 to-transparent md:h-[55%] md:from-black/70 md:via-black/25" />
      <motion.div className="pointer-events-none absolute inset-0 -z-10 bg-ink" style={{ opacity: reduce ? 0 : veil }} />

      <motion.div
        style={reduce ? undefined : { y: copyY, opacity: copyOpacity }}
        className="container-page absolute inset-x-0 bottom-0 flex flex-col items-center pb-[max(56px,9vh)] text-center"
      >
        <motion.p
          className="eyebrow text-[10px] text-sand/80"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9, duration: 1, ease: EASE }}
        >
          {campaign.eyebrow}
        </motion.p>
        <h1 className="display mt-5 text-[clamp(48px,8vw,132px)] leading-[0.92]">
          {words.map((w, i) => (
            <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
              <motion.span
                className="inline-block"
                initial={reduce ? false : { y: "105%" }}
                animate={{ y: "0%" }}
                transition={{ delay: 1 + i * 0.08, duration: 1.1, ease: EASE }}
              >
                {w}
                {i < words.length - 1 && " "}
              </motion.span>
            </span>
          ))}
        </h1>
        <motion.nav
          aria-label="Campaign"
          className="mt-8 flex flex-wrap items-center justify-center gap-x-10 gap-y-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5, duration: 1 }}
        >
          {campaign.links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="eyebrow tap-44 relative py-2 text-[11px] after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:bg-current after:transition-transform after:duration-500 after:ease-out-expo hover:after:origin-right hover:after:scale-x-0"
            >
              {l.label}
            </Link>
          ))}
        </motion.nav>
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
    <div className="absolute inset-0 bg-ink">
      <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_38%,rgb(47_93_78/0.55),transparent_70%),radial-gradient(50%_40%_at_80%_90%,rgb(199_204_200/0.08),transparent_70%)]" />
      <div className="grain absolute inset-0 opacity-[0.1] mix-blend-overlay" />
    </div>
  );
}
