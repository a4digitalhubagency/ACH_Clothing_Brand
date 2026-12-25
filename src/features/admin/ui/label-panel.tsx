"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { Label, Rate } from "@/features/shipping/shippo";
import { cn } from "@/lib/cn";
import { useStored, writeStored } from "@/lib/use-stored";

import { labelBuy, labelRates, labelReprint } from "../label-actions";

// Boxes the owner reaches for most. The last weight and box are remembered.
const BOXES = [
  { name: "Mailer", l: 35, w: 25, h: 5 },
  { name: "Small box", l: 30, w: 25, h: 10 },
  { name: "Large box", l: 45, w: 35, h: 15 },
];
const WEIGHT = "ach:admin:parcel-kg";
const BOX = "ach:admin:parcel-box";

const price = (r: Rate) => {
  try {
    return new Intl.NumberFormat("en-CA", { style: "currency", currency: r.currency }).format(Number(r.amount));
  } catch {
    return `${r.amount} ${r.currency}`;
  }
};

/**
 * Buys a courier label through Shippo without leaving the order. Courier and
 * tracking then fill in the sheet below, so "Mark shipped" stays the one
 * place the customer is told.
 */
export function LabelPanel({ code, onBought }: { code: string; onBought: (label: Label) => void }) {
  const storedKg = useStored(WEIGHT);
  const storedBox = useStored(BOX);
  const [kg, setKg] = useState<string | null>(null);
  const [box, setBox] = useState<number | null>(null);
  const [rates, setRates] = useState<Rate[] | null>(null);
  const [rate, setRate] = useState<string | null>(null);
  const [bought, setBought] = useState<Label | null>(null);
  const [error, setError] = useState<string>();
  const [again, setAgain] = useState(false);
  const [busy, setBusy] = useState(false);

  const weight = kg ?? storedKg ?? "1";
  const boxIndex = box ?? (storedBox ? Math.min(Number(storedBox) || 0, BOXES.length - 1) : 0);
  const b = BOXES[boxIndex];
  const chosen = rates?.find((r) => r.id === rate);

  async function quote() {
    setBusy(true);
    setError(undefined);
    const r = await labelRates(code, { weightKg: Number(weight), lengthCm: b.l, widthCm: b.w, heightCm: b.h });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    writeStored(WEIGHT, weight);
    writeStored(BOX, String(boxIndex));
    setRates(r.data);
    setRate(r.data[0]?.id ?? null);
  }

  async function buy(confirmAgain = false) {
    if (!rate) return;
    setBusy(true);
    setError(undefined);
    const r = await labelBuy(code, rate, confirmAgain);
    setBusy(false);
    if (!r.ok) {
      setAgain("already" in r);
      return setError(r.error);
    }
    setAgain(false);
    setBought(r.data);
    onBought(r.data);
  }

  if (bought) {
    return (
      <div className="border border-ink/15 p-4">
        <p className="eyebrow text-[10px] text-stone">Label bought</p>
        <p className="mt-1.5 text-[15px] font-medium">{bought.carrier}</p>
        {bought.trackingNumber && <p className="mt-0.5 font-mono text-[13px]">{bought.trackingNumber}</p>}
        <a
          href={bought.labelUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-3 flex h-11 items-center justify-center bg-chocolate text-[14px] font-medium text-sand"
        >
          Print the label ↗
        </a>
        <p className="mt-2 text-[12px] text-stone">Courier and tracking are filled in below.</p>
      </div>
    );
  }

  return (
    <div className="border border-ink/15 p-4">
      <div className="flex items-baseline justify-between">
        <p className="eyebrow text-[10px] text-stone">Buy a label · Shippo</p>
        {rates && (
          <button type="button" onClick={() => setRates(null)} className="min-h-11 text-[12px] underline underline-offset-4">
            Change parcel
          </button>
        )}
      </div>

      {!rates ? (
        <div className="mt-3 flex flex-col gap-3">
          <div className="grid grid-cols-3 gap-2">
            {BOXES.map((x, i) => (
              <button
                key={x.name}
                type="button"
                aria-pressed={i === boxIndex}
                onClick={() => setBox(i)}
                className={cn(
                  "flex h-14 flex-col items-center justify-center border text-[13px] transition-colors",
                  i === boxIndex ? "border-ink bg-chocolate text-sand" : "border-ink/15 hover:border-ink/40",
                )}
              >
                {x.name}
                <span className={cn("font-mono text-[10px]", i === boxIndex ? "text-sand/70" : "text-stone")}>
                  {x.l}×{x.w}×{x.h}
                </span>
              </button>
            ))}
          </div>
          <label className="flex items-center gap-3">
            <span className="text-[13px] font-medium">Weight</span>
            <input
              inputMode="decimal"
              value={weight}
              onChange={(e) => setKg(e.target.value.replace(",", "."))}
              className="h-11 w-20 border border-ink/15 bg-sand px-3 font-mono text-[16px] focus:border-ink focus:outline-none"
            />
            <span className="text-[13px] text-stone">kg, packed</span>
          </label>
          <Button type="button" variant="outline" onClick={quote} disabled={busy} aria-busy={busy} className="w-full">
            {busy ? "Asking the couriers…" : "See prices"}
          </Button>
        </div>
      ) : (
        <div className="mt-2 flex flex-col gap-3">
          <ul className="flex max-h-64 flex-col overflow-y-auto">
            {rates.map((r) => (
              <li key={r.id}>
                <label className="flex min-h-12 cursor-pointer items-center gap-3 border-b border-ink/10 py-2 text-[14px]">
                  <input type="radio" name="rate" checked={rate === r.id} onChange={() => setRate(r.id)} className="accent-ink" />
                  <span className="min-w-0 flex-1">
                    <span className="font-medium">{r.carrier}</span> {r.service}
                    {r.days != null && <span className="block text-[12px] text-stone">About {r.days} day{r.days === 1 ? "" : "s"}</span>}
                  </span>
                  <span className="font-mono text-[13px]">{price(r)}</span>
                </label>
              </li>
            ))}
          </ul>
          <Button type="button" onClick={() => buy(again)} disabled={busy || !chosen} aria-busy={busy} className="w-full justify-between">
            {busy ? "Buying…" : again ? "Buy another label" : "Buy label"} {chosen && !busy && <span className="font-mono">{price(chosen)}</span>}
          </Button>
          <p className="-mt-1 text-[12px] text-stone">Charged to the Shippo account. The customer isn’t told until you mark it shipped.</p>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 text-[13px] text-danger">
          {error}
          {again && " Buy another only if the first one is wrong."}
        </p>
      )}
    </div>
  );
}

/** Opens the order's label again, with a fresh link from Shippo. */
export function ReprintLabel({ code }: { code: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          // Opened before the await, so the browser doesn't treat it as a popup.
          const tab = window.open("", "_blank");
          setBusy(true);
          setError(undefined);
          const r = await labelReprint(code);
          setBusy(false);
          if (r.ok && tab) tab.location.href = r.data;
          else {
            tab?.close();
            if (!r.ok) setError(r.error);
          }
        }}
        className="inline-flex min-h-11 items-center text-[13px] underline underline-offset-4"
      >
        {busy ? "Opening…" : "Print the label ↗"}
      </button>
      {error && <p className="text-[12px] text-danger">{error}</p>}
    </>
  );
}
