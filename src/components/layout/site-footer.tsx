import Image from "next/image";
import Link from "next/link";

import { NewsletterForm } from "@/features/newsletter/newsletter-form";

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
    <footer className="relative overflow-hidden bg-ink text-sand">
      <div className="container-page grid gap-14 pb-10 pt-20 lg:grid-cols-[1.2fr_2fr] lg:gap-24 lg:pt-28">
        <div className="flex flex-col gap-6">
          <p className="eyebrow text-mist">The list</p>
          <h2 className="display text-[clamp(36px,4vw,56px)]">First word on the next drop.</h2>
          <NewsletterForm />
        </div>
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
          {COLUMNS.map((col) => (
            <div key={col.title} className="flex flex-col gap-4">
              <p className="eyebrow text-mist">{col.title}</p>
              <ul className="flex flex-col gap-3 text-[14px]">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-sand/80 transition-colors hover:text-sand">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="container-page flex flex-wrap items-center justify-between gap-4 border-t border-sand/10 py-6 text-[12px] text-mist">
        <div className="flex items-center gap-3">
          <Image src="/brand/coin.png" alt="" width={28} height={28} className="grayscale" />
          <span>© ACH. Anything Can Happen. Est. 22.</span>
        </div>
        <span>Ships to Nigeria, the US, Canada and Europe · Secure checkout</span>
      </div>

      <p
        aria-hidden="true"
        className="display pointer-events-none -mb-[0.2em] select-none text-center text-[34vw] leading-[0.8] tracking-[0.06em] text-sand/[0.045]"
      >
        ACH
      </p>
    </footer>
  );
}
