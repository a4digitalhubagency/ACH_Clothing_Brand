"use client";

import { motion } from "motion/react";
import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { cn } from "@/lib/cn";
import { SPRING } from "@/lib/motion";

const TABS = [
  { href: "/admin", label: "Today", match: (p: string) => p === "/admin" },
  { href: "/admin/orders", label: "Orders", match: (p: string) => p.startsWith("/admin/orders") },
  { href: "/admin/products", label: "Products", match: (p: string) => p.startsWith("/admin/products") },
  { href: "/admin/customers", label: "Customers", match: (p: string) => p.startsWith("/admin/customers") },
];

/** An opened order or message is a focused task: its own action bar replaces the tabs. */
const isDetail = (p: string) => /^\/admin\/(orders|products|customers)\/[^/]+$/.test(p);

/** A hairline that runs under a tab while its page is on the way. */
function Pending() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className={cn(
        "absolute inset-x-3 bottom-1.5 h-px origin-left bg-verdigris-deep transition-transform duration-700 ease-out-expo",
        pending ? "scale-x-100" : "scale-x-0 duration-0",
      )}
    />
  );
}

/** Top-bar tabs, wider screens. */
export function AdminNav() {
  const path = usePathname();
  return (
    <nav className="hidden flex-1 items-center gap-1 sm:flex" aria-label="Admin">
      {TABS.map((t) => {
        const active = t.match(path);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={cn("relative px-3 py-2 text-[14px] transition-colors", active ? "text-ink" : "text-stone hover:text-ink")}
          >
            {t.label}
            {active && <motion.span layoutId="admin-tab" transition={SPRING.snap} className="absolute inset-x-3 -bottom-[13px] h-0.5 bg-chocolate" />}
            <Pending />
          </Link>
        );
      })}
    </nav>
  );
}

/** Bottom tab bar, phones: the thumb's side of the screen. */
export function AdminTabs() {
  const path = usePathname();
  if (isDetail(path)) return null;
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-sand/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden"
      aria-label="Admin"
    >
      <div className="grid grid-cols-4">
        {TABS.map((t) => {
          const active = t.match(path);
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={cn("relative flex h-16 items-center justify-center text-[13px] font-medium tracking-[0.01em]", active ? "text-ink" : "text-stone")}
            >
              {active && <motion.span layoutId="admin-tab-m" transition={SPRING.snap} className="absolute inset-x-5 top-0 h-0.5 bg-chocolate" />}
              {t.label}
              <Pending />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/**
 * The admin stays open on a phone for hours. Coming back to it (unlocking,
 * switching apps) re-reads the page, so a new order is there without a pull.
 */
export function RefreshOnFocus() {
  const router = useRouter();
  useEffect(() => {
    let last = Date.now();
    const onShow = () => {
      if (document.visibilityState !== "visible" || Date.now() - last < 15_000) return;
      last = Date.now();
      router.refresh();
    };
    document.addEventListener("visibilitychange", onShow);
    return () => document.removeEventListener("visibilitychange", onShow);
  }, [router]);
  return null;
}
