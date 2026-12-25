import Link from "next/link";

import { ChevronDown } from "@/components/ui/icons";
import { NewsletterForm } from "@/features/newsletter/newsletter-form";
import { SHIPS_FROM, SHIPS_TO } from "@/lib/market";

const COLUMNS = [
  {
    title: "Shop",
    links: [
      { href: "/shop", label: "Shop all" },
      { href: "/shop/clothing", label: "Clothing" },
      { href: "/shop/accessories", label: "Accessories" },
      { href: "/shop?new=1", label: "New arrivals" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/account", label: "Your account" },
      { href: "/faq", label: "FAQ" },
      { href: "/shipping", label: "Shipping & returns" },
      { href: "/contact", label: "Contact us" },
    ],
  },
  {
    title: "ACH",
    links: [
      { href: "/about", label: "About" },
      { href: "/privacy", label: "Privacy policy" },
      { href: "/terms", label: "Terms & conditions" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-chocolate text-sand">
      <div className="container-page grid gap-10 pb-8 pt-14 sm:gap-14 sm:pb-10 sm:pt-20 lg:grid-cols-[1.2fr_2fr] lg:gap-24 lg:pt-28">
        <div id="list" className="flex scroll-mt-24 flex-col gap-6">
          <p className="eyebrow text-mist">The list</p>
          <h2 className="display text-[clamp(32px,4vw,56px)]">First word on the next drop.</h2>
          <NewsletterForm />
        </div>
        {/* Phones: one tap-to-open row per column, so the footer stays short. */}
        <div className="border-t border-sand/10 sm:hidden">
          {COLUMNS.map((col) => (
            <details key={col.title} className="group border-b border-sand/10">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between text-[14px] [&::-webkit-details-marker]:hidden">
                {col.title}
                <ChevronDown className="size-4 text-mist transition-transform duration-300 group-open:rotate-180" />
              </summary>
              <FooterLinks links={col.links} className="pb-5" />
            </details>
          ))}
        </div>
        <div className="hidden gap-10 sm:grid sm:grid-cols-3">
          {COLUMNS.map((col) => (
            <div key={col.title} className="flex flex-col gap-4">
              <p className="eyebrow text-mist">{col.title}</p>
              <FooterLinks links={col.links} />
            </div>
          ))}
        </div>
      </div>

      <div className="container-page flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-5 sm:border-t sm:border-sand/10 sm:py-6 text-[12px] text-mist">
        <span>© ACH</span>
        <span>
          Ships from {SHIPS_FROM} to {SHIPS_TO} · Secure checkout
        </span>
      </div>

      <p
        aria-hidden="true"
        className="display pointer-events-none select-none overflow-hidden whitespace-nowrap pb-[3vw] pt-[1vw] text-center text-[6.6vw] leading-[0.9] tracking-[0.02em] text-sand/[0.14]"
      >
        ANYTHING CAN HAPPEN
      </p>
    </footer>
  );
}

function FooterLinks({ links, className }: { links: { href: string; label: string }[]; className?: string }) {
  return (
    <ul className={`flex flex-col gap-3 text-[14px] ${className ?? ""}`}>
      {links.map((l) => (
        <li key={l.href}>
          <Link href={l.href} className="tap-44 relative text-sand/80 transition-colors hover:text-sand">
            {l.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
