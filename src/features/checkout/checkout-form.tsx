"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { ArrowRight, Button, ButtonLink } from "@/components/ui/button";
import { ChevronDown, LockIcon } from "@/components/ui/icons";
import { useCart } from "@/features/cart/cart-context";
import { useCurrency } from "@/features/currency/currency-context";
import { cn } from "@/lib/cn";
import { writeStored } from "@/lib/use-stored";

const COUNTRIES = [
  "Nigeria",
  "United States",
  "Canada",
  "United Kingdom",
  "France",
  "Germany",
  "Ireland",
  "Italy",
  "Netherlands",
  "Spain",
];

type Errors = Partial<Record<string, string>>;

const REQUIRED: Record<string, string> = {
  email: "Enter your email so we can send your order code.",
  firstName: "Enter your first name.",
  lastName: "Enter your last name.",
  address1: "Enter your street address.",
  city: "Enter your city.",
  region: "Enter your state, province or region.",
  phone: "Enter a phone number for the courier.",
};

export function CheckoutForm() {
  const cart = useCart();
  const { format, currency } = useCurrency();
  const router = useRouter();
  const [errors, setErrors] = useState<Errors>({});
  const [createAccount, setCreateAccount] = useState(false);
  const [billingSame, setBillingSame] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);

  if (cart.lines.length === 0 && !submitting) {
    return (
      <div className="flex flex-col items-center gap-6 py-32 text-center">
        <p className="display text-[44px]">Your bag is empty.</p>
        <p className="text-stone">Add something before you check out.</p>
        <ButtonLink href="/shop" size="lg">
          Shop the drop <ArrowRight />
        </ButtonLink>
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const next: Errors = {};
    for (const [k, msg] of Object.entries(REQUIRED)) if (!data[k]?.trim()) next[k] = msg;
    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) next.email = "That email doesn't look right.";
    if (createAccount && (data.password ?? "").length < 8) next.password = "Use at least 8 characters.";
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) {
      document.getElementById(first)?.focus();
      return;
    }

    // Preview: fake the round trip. Production: a Server Action creates the
    // order (pending), opens a Bachs checkout session and redirects to it.
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 1200));
    const code = `ACH-22-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    writeStored(
      "ach:last-order",
      JSON.stringify({
        code,
        email: data.email,
        name: `${data.firstName} ${data.lastName}`,
        address: [data.address1, data.address2, data.city, data.region, data.postal, data.country].filter(Boolean).join(", "),
        lines: cart.lines.map((l) => ({ name: l.product.name, size: l.size, qty: l.qty, image: l.product.images[0].src, total: format(l.product.price[currency] * l.qty) })),
        total: format(cart.total),
      }),
      "session",
    );
    cart.clear();
    router.push(`/order/${code}`);
  }

  const summary = (
    <div className="flex flex-col gap-5">
      <ul className="flex flex-col gap-4">
        {cart.lines.map((l) => (
          <li key={l.sku} className="flex items-center gap-4">
            <div className="relative aspect-[4/5] w-16 shrink-0 bg-sand-2">
              <Image src={l.product.images[0].src} alt="" fill sizes="64px" className="object-contain p-1" />
              <span className="absolute -right-2 -top-2 grid size-5 place-items-center rounded-full bg-ink font-mono text-[10px] text-sand">{l.qty}</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-medium">{l.product.name}</p>
              <p className="text-[12px] text-stone">Size {l.size}</p>
            </div>
            <span className="font-mono text-[13px]">{format(l.product.price[currency] * l.qty)}</span>
          </li>
        ))}
      </ul>
      <dl className="space-y-2 border-t border-ink/10 pt-5 text-[14px]">
        <Row label="Subtotal" value={format(cart.subtotal)} />
        {cart.promo && <Row label={`Discount (${cart.promo.code})`} value={`−${format(cart.discount)}`} accent />}
        <Row label="Shipping" value="Next step" muted />
        <div className="flex justify-between border-t border-ink/10 pt-3 text-[17px] font-medium">
          <dt>Total</dt>
          <dd className="font-mono">
            <span className="mr-2 text-[11px] text-stone">{currency}</span>
            {format(cart.total)}
          </dd>
        </div>
      </dl>
    </div>
  );

  return (
    <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:gap-20">
      {/* Mobile: collapsible summary */}
      <div className="border-y border-ink/10 lg:hidden">
        <button onClick={() => setSummaryOpen((o) => !o)} aria-expanded={summaryOpen} className="flex h-14 w-full items-center justify-between text-[14px]">
          <span className="flex items-center gap-2">
            {summaryOpen ? "Hide" : "Show"} order summary <ChevronDown className={cn("size-4 transition-transform", summaryOpen && "rotate-180")} />
          </span>
          <span className="font-mono">{format(cart.total)}</span>
        </button>
        <AnimatePresence initial={false}>
          {summaryOpen && (
            <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
              <div className="pb-6">{summary}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-12">
        <Section n="01" title="Contact">
          <Field id="email" label="Email" type="email" autoComplete="email" error={errors.email} />
          <label className="flex items-center gap-3 text-[14px]">
            <input type="checkbox" checked={createAccount} onChange={(e) => setCreateAccount(e.target.checked)} className="size-4 accent-ink" />
            Create an account to track this order and save your address
          </label>
          <AnimatePresence initial={false}>
            {createAccount && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <Field id="password" label="Password" type="password" autoComplete="new-password" error={errors.password} hint="At least 8 characters." />
              </motion.div>
            )}
          </AnimatePresence>
          <p className="text-[13px] text-stone">Checking out as a guest is fine. You’ll still get your order code by email.</p>
        </Section>

        <Section n="02" title="Delivery">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="country" className="text-[13px] font-medium">Country</label>
            <div className="relative">
              <select id="country" name="country" autoComplete="country-name" className="h-12 w-full appearance-none border border-ink/15 bg-sand px-3 text-[15px] focus:border-ink focus:outline-none">
                {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="firstName" label="First name" autoComplete="given-name" error={errors.firstName} />
            <Field id="lastName" label="Last name" autoComplete="family-name" error={errors.lastName} />
          </div>
          <Field id="address1" label="Street address" autoComplete="address-line1" error={errors.address1} />
          <Field id="address2" label="Apartment, suite, etc. (optional)" autoComplete="address-line2" />
          <div className="grid gap-4 sm:grid-cols-3">
            <Field id="city" label="City" autoComplete="address-level2" error={errors.city} />
            <Field id="region" label="State / region" autoComplete="address-level1" error={errors.region} />
            <Field id="postal" label="Postcode (optional)" autoComplete="postal-code" />
          </div>
          <Field id="phone" label="Phone" type="tel" autoComplete="tel" error={errors.phone} hint="For the courier only." />
        </Section>

        <Section n="03" title="Shipping">
          <div className="border border-dashed border-ink/20 p-4 text-[14px] text-stone">
            Shipping options and delivery windows appear here once the client confirms zones and rates.
          </div>
        </Section>

        <Section n="04" title="Payment">
          <label className="flex items-center gap-3 text-[14px]">
            <input type="checkbox" checked={billingSame} onChange={(e) => setBillingSame(e.target.checked)} className="size-4 accent-ink" />
            Billing address is the same as delivery
          </label>
          {!billingSame && <p className="border border-dashed border-ink/20 p-4 text-[14px] text-stone">Billing address fields go here.</p>}
          <p className="flex items-start gap-3 bg-sand-2 p-4 text-[14px]">
            <LockIcon className="mt-0.5 size-4 shrink-0" />
            You’ll pay on our payment partner’s secure page by card, bank transfer or wallet, then come straight back here.
          </p>
        </Section>

        <Button type="submit" size="lg" disabled={submitting} className="w-full justify-between">
          {submitting ? "Securing your order…" : `Continue to payment · ${format(cart.total)}`}
          {!submitting && <ArrowRight />}
        </Button>
      </form>

      <aside className="hidden lg:block">
        <div className="sticky top-[96px] bg-sand-2/60 p-8">
          <p className="eyebrow mb-6 text-stone">Order summary</p>
          {summary}
        </div>
      </aside>
    </div>
  );
}

function Section({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-4 flex w-full items-baseline gap-4 border-b border-ink/10 pb-3">
        <span className="font-mono text-[12px] text-stone">{n}</span>
        <span className="display text-[32px]">{title}</span>
      </legend>
      {children}
    </fieldset>
  );
}

function Field({
  id,
  label,
  error,
  hint,
  ...input
}: { id: string; label: string; error?: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium">
        {label}
      </label>
      <input
        id={id}
        name={id}
        aria-invalid={!!error}
        aria-describedby={describedBy}
        className={cn(
          "h-12 border bg-sand px-3 text-[15px] transition-colors focus:outline-none",
          error ? "border-danger" : "border-ink/15 focus:border-ink",
        )}
        {...input}
      />
      {error ? (
        <p id={`${id}-error`} className="text-[12px] text-danger">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-[12px] text-stone">{hint}</p>
      ) : null}
    </div>
  );
}

function Row({ label, value, muted, accent }: { label: string; value: string; muted?: boolean; accent?: boolean }) {
  return (
    <div className={cn("flex justify-between", accent && "text-verdigris-deep")}>
      <dt className={accent ? "" : "text-stone"}>{label}</dt>
      <dd className={muted ? "text-stone" : "font-mono"}>{value}</dd>
    </div>
  );
}
