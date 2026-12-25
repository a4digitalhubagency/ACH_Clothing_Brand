import Link from "next/link";

import { cn } from "@/lib/cn";

type Variant = "solid" | "outline" | "light" | "ghost-light" | "link";
type Size = "md" | "lg";

const base =
  "group/btn relative isolate inline-flex items-center justify-center gap-3 overflow-hidden font-medium tracking-[0.01em] transition-[background-color,color,border-color,transform] duration-300 ease-out-expo active:scale-[0.985] disabled:pointer-events-none disabled:opacity-100";

// A fill that sweeps in from the left on hover, and on press for touch:
// transform only, under the label.
const sweep =
  "before:absolute before:inset-0 before:-z-10 before:origin-left before:scale-x-0 before:transition-transform before:duration-500 before:ease-out-expo hover:before:scale-x-100 active:before:scale-x-100";

const variants: Record<Variant, string> = {
  solid: `bg-verdigris-deep text-sand before:bg-chocolate disabled:bg-stone/60 ${sweep}`,
  outline: `border border-ink/25 text-ink before:bg-ink hover:border-ink hover:text-sand active:text-sand disabled:text-stone ${sweep}`,
  light: `bg-sand text-ink before:bg-white ${sweep}`,
  "ghost-light": `border border-sand/25 text-sand before:bg-sand hover:border-sand hover:text-ink active:text-ink ${sweep}`,
  link: "px-0! h-auto! text-current underline decoration-current/30 underline-offset-[6px] hover:decoration-current",
};

const sizes: Record<Size, string> = {
  md: "h-12 px-6 text-sm",
  lg: "h-14 px-8 text-[15px]",
};

export function buttonClass(variant: Variant = "solid", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

type CommonProps = { variant?: Variant; size?: Size; className?: string; children: React.ReactNode };

export function Button({
  variant,
  size,
  className,
  ...props
}: CommonProps & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({
  variant,
  size,
  className,
  href,
  ...props
}: CommonProps & { href: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  return <Link href={href} className={buttonClass(variant, size, className)} {...props} />;
}

/** Arrow that nudges right on hover of the parent button. */
export function ArrowRight({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className={cn("size-4 transition-transform duration-300 ease-out-expo group-hover/btn:translate-x-1", className)}
    >
      <path d="M1 8h13M9 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}
