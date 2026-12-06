"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";

import { getProduct } from "@/features/catalog/queries";
import type { Product } from "@/features/catalog/types";
import { useCurrency } from "@/features/currency/currency-context";
import { useIsClient, useStored, writeStored } from "@/lib/use-stored";

// Preview cart: client state persisted to localStorage.
// Production: the same shape, synced to a server cart keyed by a cookie so it
// survives devices and the checkout can trust it. Prices are always re-read
// from the catalog, never stored in the cart.

const KEY = "ach:cart";

export type CartLine = { sku: string; slug: string; size: string; qty: number };
type Promo = { code: string; percent: number };
type State = { lines: CartLine[]; promo: Promo | null };

type Action =
  | { type: "add"; line: CartLine }
  | { type: "setQty"; sku: string; qty: number }
  | { type: "remove"; sku: string }
  | { type: "promo"; promo: Promo | null }
  | { type: "clear" };

const MAX_QTY = 10;
const EMPTY: State = { lines: [], promo: null };

function parse(raw: string | null): State {
  if (!raw) return EMPTY;
  try {
    const s = JSON.parse(raw) as State;
    return Array.isArray(s.lines) ? s : EMPTY;
  } catch {
    return EMPTY;
  }
}

function reducer(state: State, a: Action): State {
  switch (a.type) {
    case "add": {
      const existing = state.lines.find((l) => l.sku === a.line.sku);
      const lines = existing
        ? state.lines.map((l) => (l.sku === a.line.sku ? { ...l, qty: Math.min(l.qty + a.line.qty, MAX_QTY) } : l))
        : [...state.lines, a.line];
      return { ...state, lines };
    }
    case "setQty":
      return {
        ...state,
        lines: state.lines.map((l) => (l.sku === a.sku ? { ...l, qty: Math.max(1, Math.min(a.qty, MAX_QTY)) } : l)),
      };
    case "remove":
      return { ...state, lines: state.lines.filter((l) => l.sku !== a.sku) };
    case "promo":
      return { ...state, promo: a.promo };
    case "clear":
      return { lines: [], promo: null };
  }
}

export type DetailedLine = CartLine & { product: Product; stock: number };

type Ctx = {
  lines: DetailedLine[];
  count: number;
  subtotal: number;
  discount: number;
  total: number;
  promo: Promo | null;
  isOpen: boolean;
  open: () => void;
  close: () => void;
  add: (line: CartLine) => void;
  setQty: (sku: string, qty: number) => void;
  remove: (sku: string) => void;
  restore: (line: CartLine) => void;
  applyPromo: (code: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  clearPromo: () => void;
  clear: () => void;
};

const CartContext = createContext<Ctx | null>(null);

// Preview-only promo table. Production validates against the PromoCode table.
const PREVIEW_PROMOS: Record<string, number> = { ACH10: 10 };

export function CartProvider({ children }: { children: React.ReactNode }) {
  // The cart lives in localStorage; React reads it as an external store, so
  // every tab stays in sync and the server render is simply an empty cart.
  const raw = useStored(KEY);
  const state = useMemo(() => parse(raw), [raw]);
  const dispatch = useCallback((a: Action) => writeStored(KEY, JSON.stringify(reducer(parse(localStorage.getItem(KEY)), a))), []);
  const [isOpen, setOpen] = useState(false);
  const { currency } = useCurrency();

  const lines = useMemo(
    () =>
      state.lines.flatMap((l) => {
        const product = getProduct(l.slug);
        const variant = product?.variants.find((v) => v.sku === l.sku);
        return product && variant ? [{ ...l, product, stock: variant.stock }] : [];
      }),
    [state.lines],
  );

  const subtotal = lines.reduce((sum, l) => sum + l.product.price[currency] * l.qty, 0);
  const discount = state.promo ? Math.round((subtotal * state.promo.percent) / 100) : 0;

  const applyPromo = useCallback(async (raw: string) => {
    const code = raw.trim().toUpperCase();
    await new Promise((r) => setTimeout(r, 600));
    const percent = PREVIEW_PROMOS[code];
    if (!percent) return { ok: false as const, error: `${code || "That code"} isn't a valid code.` };
    dispatch({ type: "promo", promo: { code, percent } });
    return { ok: true as const };
  }, [dispatch]);

  const value: Ctx = {
    lines,
    count: lines.reduce((n, l) => n + l.qty, 0),
    subtotal,
    discount,
    total: subtotal - discount,
    promo: state.promo,
    isOpen,
    open: () => setOpen(true),
    close: () => setOpen(false),
    add: (line) => dispatch({ type: "add", line }),
    setQty: (sku, qty) => dispatch({ type: "setQty", sku, qty }),
    remove: (sku) => dispatch({ type: "remove", sku }),
    restore: (line) => dispatch({ type: "add", line }),
    applyPromo,
    clearPromo: () => dispatch({ type: "promo", promo: null }),
    clear: () => dispatch({ type: "clear" }),
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): Ctx {
  const ctx = useContext(CartContext);
  const isClient = useIsClient();
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  // The server always renders an empty bag; match it until hydrated.
  return isClient ? ctx : { ...ctx, lines: [], count: 0, subtotal: 0, discount: 0, total: 0, promo: null };
}
