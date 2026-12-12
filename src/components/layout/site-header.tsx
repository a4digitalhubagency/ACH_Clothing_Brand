"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { BagIcon, CloseIcon, MenuIcon, SearchIcon } from "@/components/ui/icons";
import { useDialog } from "@/components/ui/use-dialog";
import { useCart } from "@/features/cart/cart-context";
import { SearchOverlay } from "@/features/search/search-overlay";
import { cn } from "@/lib/cn";

import { CurrencySwitch } from "./currency-switch";
import { EASE } from "@/lib/motion";

const NAV = [
  { href: "/shop", label: "Shop all" },
  { href: "/shop/clothing", label: "Clothing" },
  { href: "/shop/accessories", label: "Accessories" },
  { href: "/about", label: "About" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { count, open } = useCart();
  const [scrolled, setScrolled] = useState(false);
  // The menu belongs to the page it was opened on, so navigating closes it.
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const menuOpen = menuFor === pathname;
  const [searchFor, setSearchFor] = useState<string | null>(null);
  const searchOpen = searchFor === pathname;

  // "/" or Cmd/Ctrl+K opens search from anywhere, unless you're typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setSearchFor(pathname);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [pathname]);

  // Over the home hero the bar is transparent with light type; once you scroll
  // past the hero (or on any other page) it turns solid sand.
  const overHero = pathname === "/" && !scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight * 0.75);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-40 transition-[background-color,color,border-color] duration-500 ease-out-expo",
          overHero ? "border-b border-transparent text-sand" : "border-b border-ink/10 bg-sand/95 text-ink backdrop-blur-sm",
        )}
      >
        <div className="container-page grid h-[72px] grid-cols-[1fr_auto] items-center gap-4 lg:grid-cols-[1fr_auto_1fr]">
          <Logo />

          <nav aria-label="Primary" className="hidden items-center gap-7 text-[13px] lg:flex">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={pathname === n.href ? "page" : undefined}
                className="relative py-2 after:absolute after:inset-x-0 after:bottom-1 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-500 after:ease-out-expo hover:after:scale-x-100 aria-[current=page]:after:scale-x-100"
              >
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center justify-end gap-1 sm:gap-3">
            <div className="mr-2 hidden md:block">
              <CurrencySwitch tone={overHero ? "light" : "dark"} />
            </div>
            <button
              onClick={() => setSearchFor(pathname)}
              aria-label="Search the shop"
              aria-haspopup="dialog"
              aria-keyshortcuts="/ Control+K Meta+K"
              className="inline-flex size-11 items-center justify-center"
            >
              <SearchIcon />
            </button>
            <button
              onClick={open}
              aria-label={`Open bag, ${count} ${count === 1 ? "item" : "items"}`}
              className="relative inline-flex size-11 lg:-mr-2 items-center justify-center"
            >
              <BagIcon />
              <AnimatePresence>
                {count > 0 && (
                  <motion.span
                    key={count}
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.4, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 500, damping: 22 }}
                    className={cn(
                      "absolute right-1 top-1.5 grid size-[18px] place-items-center rounded-full font-mono text-[10px]",
                      overHero ? "bg-sand text-ink" : "bg-ink text-sand",
                    )}
                  >
                    {count}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
            <button
              onClick={() => setMenuFor(pathname)}
              className="-mr-2 inline-flex size-11 items-center justify-center lg:hidden"
              aria-label="Open menu"
              aria-expanded={menuOpen}
            >
              <MenuIcon />
            </button>
          </div>
        </div>
      </header>

      <SearchOverlay open={searchOpen} onClose={() => setSearchFor(null)} />
      <MobileMenu open={menuOpen} onClose={() => setMenuFor(null)} pathname={pathname} />
    </>
  );
}

function MobileMenu({ open, onClose, pathname }: { open: boolean; onClose: () => void; pathname: string }) {
  const ref = useDialog<HTMLDivElement>(open, onClose);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          initial={{ clipPath: "inset(0 0 100% 0)" }}
          animate={{ clipPath: "inset(0 0 0% 0)" }}
          exit={{ clipPath: "inset(0 0 100% 0)" }}
          transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-50 flex flex-col bg-ink text-sand lg:hidden"
        >
          <div className="container-page flex h-[72px] items-center justify-between">
            <Logo />
            <button onClick={onClose} aria-label="Close menu" className="-mr-2 inline-flex size-11 items-center justify-center" data-autofocus>
              <CloseIcon />
            </button>
          </div>
          <nav aria-label="Mobile" className="container-page mt-8 flex flex-col">
            {NAV.map((n, i) => (
              <motion.div
                key={n.href}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 + i * 0.06, duration: 0.7, ease: EASE }}
                className="border-b border-sand/10"
              >
                <Link
                  href={n.href}
                  aria-current={pathname === n.href ? "page" : undefined}
                  className="display block py-5 text-5xl aria-[current=page]:text-verdigris"
                >
                  {n.label}
                </Link>
              </motion.div>
            ))}
          </nav>
          <div className="container-page mt-auto flex items-center justify-between pb-10">
            <CurrencySwitch tone="light" />
            <span className="eyebrow text-mist">Est. 22</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Coin mark plus wordmark. The coin turns once on hover, like flipping it in your hand. */
function Logo() {
  return (
    <Link href="/" aria-label="ACH home" className="group flex items-center gap-3 justify-self-start">
      <span className="relative size-9 shrink-0 transition-transform duration-700 ease-out-expo [transform-style:preserve-3d] group-hover:[transform:rotateY(360deg)] motion-reduce:transition-none">
        <Image src="/brand/coin.png" alt="" width={72} height={72} priority className="size-9 rounded-full" />
      </span>
      <span className="display text-[26px] leading-none tracking-[0.22em]">ACH</span>
    </Link>
  );
}
