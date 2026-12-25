import Link from "next/link";

import { cn } from "@/lib/cn";

/**
 * Centred section opener: small mono kicker, serif title, optional underlined
 * link. One measure for every section so the page reads as a single edit.
 */
export function SectionHead({
  kicker,
  title,
  link,
  id,
  tone = "dark",
  className,
  children,
}: {
  kicker?: string;
  title: React.ReactNode;
  link?: { href: string; label: string };
  id?: string;
  tone?: "dark" | "light";
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={cn("container-page flex flex-col items-center text-center", className)}>
      {kicker && <p className={cn("eyebrow text-[10px]", tone === "light" ? "text-sand/70" : "text-stone")}>{kicker}</p>}
      <h2 id={id} className="display mt-4 text-[clamp(36px,4.4vw,64px)] leading-[1]">
        {title}
      </h2>
      {children}
      {link && <UnderlineLink href={link.href} className="mt-6">{link.label}</UnderlineLink>}
    </div>
  );
}

/** Small-caps text link with an underline that withdraws on hover. */
export function UnderlineLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "eyebrow tap-44 relative inline-block py-1.5 text-[10.5px] after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:bg-current after:transition-transform after:duration-500 after:ease-out-expo hover:after:origin-right hover:after:scale-x-0",
        className,
      )}
    >
      {children}
    </Link>
  );
}
