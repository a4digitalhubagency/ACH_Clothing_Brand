"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { ArrowRight, Button } from "@/components/ui/button";
import { Field, Select, TextArea } from "@/components/ui/field";
import { CloseIcon, PlusIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { DURATION, EASE } from "@/lib/motion";

import { deleteProduct, saveProduct, uploadProductImage, type ProductInput } from "../product-actions";
import type { EditableProduct } from "../products";

const VIEWS = ["Front", "Back", "Side", "Detail"];
const STATUSES = [
  { value: "DRAFT", label: "Draft", hint: "Only you can see it." },
  { value: "ACTIVE", label: "On the store", hint: "Customers can see and buy it." },
  { value: "ARCHIVED", label: "Hidden", hint: "Off the store. Old orders still show it." },
] as const;
const PRESET_SIZES = ["XS", "S", "M", "L", "XL"];

type Photo = { key: string; url?: string; preview?: string; view: string; error?: string };
type Size = { key: string; id?: string; size: string; stock: number };
type Spec = { key: string; label: string; value: string };

let n = 0;
const key = () => `k${++n}`;
const title = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

/** Shrinks a phone photo to 2000px WebP in the browser, so uploads are quick and small. */
async function shrink(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.86));
    return blob ? new File([blob], "photo.webp", { type: "image/webp" }) : file;
  } catch {
    return file;
  }
}

export function ProductForm({ product, categories }: { product: EditableProduct | null; categories: Array<{ id: string; name: string }> }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<{ text: string; field?: string }>();
  const [saved, setSaved] = useState(false);

  const [name, setName] = useState(product?.name ?? "");
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? categories[0]?.id ?? "");
  const [colourName, setColourName] = useState(product?.colourName ?? "");
  const [colourSwatch, setColourSwatch] = useState(product?.colourSwatch ?? "#1c1e1f");
  const [cad, setCad] = useState(product ? String(product.cad) : "");
  const [usd, setUsd] = useState(product ? String(product.usd) : "");
  const [ngn, setNgn] = useState(product ? String(product.ngn) : "");
  const [tagline, setTagline] = useState(product?.tagline ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [hanger, setHanger] = useState(product?.hanger ?? "SHOULDER");
  const [status, setStatus] = useState<EditableProduct["status"]>(product?.status ?? "DRAFT");
  const [photos, setPhotos] = useState<Photo[]>(() => (product?.images ?? []).map((i) => ({ key: key(), url: i.url, view: title(i.view) })));
  const [sizes, setSizes] = useState<Size[]>(() => (product?.sizes ?? []).map((s) => ({ key: key(), ...s })));
  const [specs, setSpecs] = useState<Spec[]>(() => (product?.specs ?? []).map((s) => ({ key: key(), ...s })));
  const fileRef = useRef<HTMLInputElement>(null);

  const uploading = photos.some((p) => !p.url && !p.error);
  const touch = () => {
    setSaved(false);
    setError(undefined);
  };
  const err = (field: string) => (error?.field === field ? error.text : undefined);

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    touch();
    const added = [...files].slice(0, 12 - photos.length).map((file, i) => ({ file, photo: { key: key(), preview: URL.createObjectURL(file), view: VIEWS[(photos.length + i) % VIEWS.length] } }));
    setPhotos((p) => [...p, ...added.map((a) => a.photo)]);
    await Promise.all(
      added.map(async ({ file, photo }) => {
        const form = new FormData();
        form.set("file", await shrink(file));
        const r = await uploadProductImage(form).catch(() => ({ ok: false as const, error: "Upload failed. Try again." }));
        setPhotos((list) => list.map((p) => (p.key === photo.key ? (r.ok ? { ...p, url: r.url } : { ...p, error: r.error }) : p)));
      }),
    );
  }

  function submit() {
    const input: ProductInput = {
      id: product?.id,
      name,
      categoryId,
      tagline,
      description,
      status,
      colourName,
      colourSwatch,
      hanger,
      cad: Number(cad.replace(/[^\d.]/g, "")) || 0,
      usd: Number(usd.replace(/[^\d.]/g, "")) || 0,
      ngn: Number(ngn.replace(/[^\d.]/g, "")) || 0,
      images: photos.filter((p) => p.url).map((p) => ({ url: p.url!, view: p.view })),
      sizes: sizes.map(({ id, size, stock }) => ({ id, size: size.trim(), stock })),
      specs: specs.filter((s) => s.label.trim() && s.value.trim()).map(({ label, value }) => ({ label, value })),
    };
    start(async () => {
      const r = await saveProduct(input);
      if (!r.ok) {
        setError({ text: r.error, field: r.field });
        return;
      }
      navigator.vibrate?.(12);
      setSaved(true);
      if (!product) router.replace(`/admin/products/${r.id}`);
    });
  }

  return (
    <form
      noValidate
      onChange={touch}
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex flex-col gap-10 pb-28"
    >
      <Section title="Photos" hint="The first one leads in the shop. Plain backgrounds look best.">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          <AnimatePresence initial={false}>
            {photos.map((p, i) => (
              <motion.div
                key={p.key}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: DURATION.quick, ease: EASE }}
                className="flex flex-col gap-1.5"
              >
                <div className="relative aspect-[4/5] bg-sand-2">
                  {(p.url ?? p.preview) && (
                    <Image src={p.url ?? p.preview!} alt="" fill sizes="160px" unoptimized={!p.url} className={cn("object-contain p-1.5", !p.url && "opacity-50")} />
                  )}
                  {!p.url && !p.error && <span className="absolute inset-x-3 bottom-3 h-0.5 animate-pulse bg-chocolate/40" aria-label="Uploading" />}
                  {p.error && <p className="absolute inset-x-1 bottom-1 bg-sand/95 p-1 text-[11px] leading-tight text-danger">{p.error}</p>}
                  {i === 0 && p.url && <span className="eyebrow absolute left-1.5 top-1.5 bg-chocolate px-1.5 py-0.5 text-[9px] text-sand">Main</span>}
                  <button
                    type="button"
                    aria-label="Remove photo"
                    onClick={() => {
                      touch();
                      setPhotos((list) => list.filter((x) => x.key !== p.key));
                    }}
                    className="absolute right-0 top-0 grid size-10 place-items-center text-ink/70 hover:text-ink"
                  >
                    <span className="grid size-6 place-items-center rounded-full bg-sand/90">
                      <CloseIcon className="size-3.5" />
                    </span>
                  </button>
                </div>
                <div className="flex gap-1">
                  <select
                    aria-label="Which view"
                    value={p.view}
                    onChange={(e) => setPhotos((list) => list.map((x) => (x.key === p.key ? { ...x, view: e.target.value } : x)))}
                    className="h-9 min-w-0 flex-1 border border-ink/15 bg-sand px-1.5 text-[12px]"
                  >
                    {VIEWS.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                  {i > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        touch();
                        setPhotos((list) => [p, ...list.filter((x) => x.key !== p.key)]);
                      }}
                      className="h-9 shrink-0 border border-ink/15 px-2 text-[11px]"
                    >
                      Main
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {photos.length < 12 && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className={cn(
                "flex aspect-[4/5] flex-col items-center justify-center gap-2 border border-dashed text-[13px] transition-colors hover:border-ink",
                err("images") ? "border-danger text-danger" : "border-ink/25 text-stone",
              )}
            >
              <PlusIcon className="size-5" />
              Add photos
            </button>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            void addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        {err("images") && <p className="text-[12px] text-danger">{err("images")}</p>}
      </Section>

      <Section title="The piece">
        <Field id="name" label="Name" value={name} onChange={(e) => setName(e.target.value)} error={err("name")} autoCapitalize="words" />
        <div className="grid grid-cols-[1fr_auto] items-start gap-3">
          <Field id="colourName" label="Colour" value={colourName} onChange={(e) => setColourName(e.target.value)} error={err("colourName")} placeholder="Black" />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="swatch" className="text-[13px] font-medium">
              Swatch
            </label>
            <input id="swatch" type="color" value={colourSwatch} onChange={(e) => setColourSwatch(e.target.value)} className="h-12 w-16 cursor-pointer border border-ink/15 bg-sand p-1" />
          </div>
        </div>
        <Select id="categoryId" label="Category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} error={err("categoryId")}>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Field id="tagline" label="One line under the name" value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Boxy cut · 300gsm jersey" hint="Optional" />
        <TextArea id="description" label="Description" value={description} onChange={(e) => setDescription(e.target.value)} error={err("description")} />
      </Section>

      <Section title="Price" hint="Each is charged exactly as you set it. The site doesn't convert.">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Field id="cad" label="Canadian dollars (CA$)" inputMode="decimal" value={cad} onChange={(e) => setCad(e.target.value)} error={err("cad")} placeholder="85" />
          <Field id="usd" label="US dollars ($)" inputMode="decimal" value={usd} onChange={(e) => setUsd(e.target.value)} error={err("usd")} placeholder="60" />
          <Field id="ngn" label="Naira (₦)" inputMode="decimal" value={ngn} onChange={(e) => setNgn(e.target.value)} error={err("ngn")} placeholder="84000" />
        </div>
      </Section>

      <Section title="Sizes" hint={product ? "To change stock for an existing size, tap the piece on Products." : "How many you have of each, to start."}>
        {sizes.length === 0 && (
          <button
            type="button"
            onClick={() => setSizes(PRESET_SIZES.map((size) => ({ key: key(), size, stock: 0 })))}
            className="flex h-12 items-center justify-center border border-dashed border-ink/25 text-[14px] hover:border-ink"
          >
            Add XS to XL
          </button>
        )}
        <ul className="flex flex-col divide-y divide-ink/10">
          {sizes.map((s) => (
            <li key={s.key} className="flex items-center gap-3 py-2">
              <input
                aria-label="Size"
                value={s.size}
                onChange={(e) => setSizes((list) => list.map((x) => (x.key === s.key ? { ...x, size: e.target.value.toUpperCase() } : x)))}
                className="h-11 w-20 border border-ink/15 bg-sand px-3 font-mono text-[15px] focus:border-ink focus:outline-none"
              />
              {s.id ? (
                <p className="flex-1 text-[13px] text-stone">{s.stock} in stock</p>
              ) : (
                <label className="flex flex-1 items-center gap-2 text-[13px] text-stone">
                  <input
                    aria-label={`${s.size || "New size"} in stock`}
                    inputMode="numeric"
                    value={s.stock}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => setSizes((list) => list.map((x) => (x.key === s.key ? { ...x, stock: Math.min(9999, Number(e.target.value.replace(/\D/g, "")) || 0) } : x)))}
                    className="h-11 w-16 border border-ink/15 bg-sand text-center font-mono text-[15px] text-ink focus:border-ink focus:outline-none"
                  />
                  in stock
                </label>
              )}
              <button
                type="button"
                aria-label={`Remove size ${s.size}`}
                onClick={() => setSizes((list) => list.filter((x) => x.key !== s.key))}
                className="grid size-11 place-items-center text-stone hover:text-ink"
              >
                <CloseIcon className="size-4" />
              </button>
            </li>
          ))}
        </ul>
        <AddRow onClick={() => setSizes((list) => [...list, { key: key(), size: "", stock: 0 }])}>Add a size</AddRow>
        {err("sizes") && <p className="text-[12px] text-danger">{err("sizes")}</p>}
      </Section>

      <Section title="Details" hint="Shown as a short list on the product page, like Fit: Boxy.">
        <ul className="flex flex-col gap-2">
          {specs.map((s) => (
            <li key={s.key} className="flex items-center gap-2">
              <input
                aria-label="Label"
                placeholder="Fit"
                value={s.label}
                onChange={(e) => setSpecs((list) => list.map((x) => (x.key === s.key ? { ...x, label: e.target.value } : x)))}
                className="h-11 w-28 min-w-0 border border-ink/15 bg-sand px-3 text-[15px] focus:border-ink focus:outline-none"
              />
              <input
                aria-label="Value"
                placeholder="Boxy"
                value={s.value}
                onChange={(e) => setSpecs((list) => list.map((x) => (x.key === s.key ? { ...x, value: e.target.value } : x)))}
                className="h-11 min-w-0 flex-1 border border-ink/15 bg-sand px-3 text-[15px] focus:border-ink focus:outline-none"
              />
              <button type="button" aria-label="Remove detail" onClick={() => setSpecs((list) => list.filter((x) => x.key !== s.key))} className="grid size-11 shrink-0 place-items-center text-stone hover:text-ink">
                <CloseIcon className="size-4" />
              </button>
            </li>
          ))}
        </ul>
        <AddRow onClick={() => setSpecs((list) => [...list, { key: key(), label: "", value: "" }])}>Add a detail</AddRow>
        <Select id="hanger" label="On the homepage rail, it hangs from" value={hanger} onChange={(e) => setHanger(e.target.value as typeof hanger)}>
          <option value="SHOULDER">The shoulders (tops, jackets)</option>
          <option value="CLIP">A clip (trousers, shorts)</option>
        </Select>
      </Section>

      <Section title="Who can see it">
        <div role="radiogroup" aria-label="Who can see it" className="flex flex-col divide-y divide-ink/10 border-y border-ink/10">
          {STATUSES.map((s) => (
            <label key={s.value} className="flex min-h-14 cursor-pointer items-center gap-3 py-2">
              <input type="radio" name="status" value={s.value} checked={status === s.value} onChange={() => setStatus(s.value)} className="size-4 accent-ink" />
              <span className="flex-1">
                <span className="block text-[15px] font-medium">{s.label}</span>
                <span className="block text-[12px] text-stone">{s.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </Section>

      {product && <DeleteProduct id={product.id} name={product.name} />}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-sand/95 px-5 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 backdrop-blur-sm">
        <div className="mx-auto flex max-w-2xl flex-col gap-2">
          <AnimatePresence initial={false}>
            {(error || saved) && (
              <motion.p
                role={error ? "alert" : "status"}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: DURATION.quick, ease: EASE }}
                className={cn("overflow-hidden text-[13px]", error ? "text-danger" : "text-verdigris-deep")}
              >
                {error ? error.text : status === "ACTIVE" ? "Saved. The store shows it now." : "Saved."}
              </motion.p>
            )}
          </AnimatePresence>
          <Button type="submit" size="lg" disabled={pending || uploading} aria-busy={pending} className="w-full justify-between">
            {pending ? "Saving…" : uploading ? "Uploading photos…" : product ? "Save changes" : "Create product"}
            <ArrowRight />
          </Button>
        </div>
      </div>
    </form>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="border-b border-ink pb-3">
        <h2 className="text-[13px] font-medium uppercase tracking-[0.14em]">{title}</h2>
        {hint && <p className="mt-1 text-[12px] text-stone">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function AddRow({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex min-h-11 items-center gap-2 self-start text-[14px] font-medium">
      <PlusIcon className="size-4" />
      {children}
    </button>
  );
}

function DeleteProduct({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  return (
    <section className="border-t border-ink/10 pt-6">
      {confirm ? (
        <div className="flex flex-col gap-3">
          <p className="text-[14px]">
            Delete {name}? If anyone has bought it, it’s hidden instead so their order still shows it.
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              className="border-danger text-danger hover:bg-danger hover:text-sand"
              onClick={() =>
                start(async () => {
                  const r = await deleteProduct(id);
                  if (r.ok) router.replace("/admin/products");
                })
              }
            >
              {pending ? "Deleting…" : "Delete"}
            </Button>
            <Button type="button" variant="link" onClick={() => setConfirm(false)}>
              Keep it
            </Button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirm(true)} className="min-h-11 text-[14px] text-danger underline underline-offset-4">
          Delete this product
        </button>
      )}
    </section>
  );
}
