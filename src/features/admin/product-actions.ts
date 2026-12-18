"use server";

import { createHash, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";

import { CATALOG_TAG } from "@/features/catalog/repo";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

import { requireAdmin } from "./auth";

const MAX_BYTES = 3 * 1024 * 1024;

export type UploadResult = { ok: true; url: string } | { ok: false; error: string };

/**
 * Stores one product photo and returns its URL. The browser shrinks photos to
 * 2000px WebP before sending, so a phone picture arrives well under the limit.
 */
export async function uploadProductImage(form: FormData): Promise<UploadResult> {
  await requireAdmin();
  const file = form.get("file");
  if (!(file instanceof File) || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) return { ok: false, error: "Use a JPEG, PNG or WebP photo." };
  if (file.size > MAX_BYTES) return { ok: false, error: "That photo is too large. Try a smaller one." };
  const name = `${randomUUID()}.${file.type === "image/png" ? "png" : file.type === "image/jpeg" ? "jpg" : "webp"}`;

  if (env.CLOUDINARY_URL) return toCloudinary(file, env.CLOUDINARY_URL);
  if (env.NODE_ENV === "production") return { ok: false, error: "Photo storage isn't connected yet. Set CLOUDINARY_URL." };
  const dir = join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, name), Buffer.from(await file.arrayBuffer()));
  return { ok: true, url: `/uploads/${name}` };
}

/** Signed upload to Cloudinary's REST API; no SDK needed for one call. */
async function toCloudinary(file: File, url: string): Promise<UploadResult> {
  const [, key, secret, cloud] = url.match(/^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/)!;
  const folder = "products";
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = createHash("sha1").update(`folder=${folder}&timestamp=${timestamp}${secret}`).digest("hex");
  const body = new FormData();
  body.set("file", file);
  body.set("folder", folder);
  body.set("timestamp", timestamp);
  body.set("api_key", key);
  body.set("signature", signature);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body });
  const json = (await res.json().catch(() => null)) as { secure_url?: string; error?: { message: string } } | null;
  if (!res.ok || !json?.secure_url) {
    console.error("[upload] cloudinary failed", res.status, json?.error?.message);
    return { ok: false, error: "Upload failed. Try again." };
  }
  return { ok: true, url: json.secure_url };
}

const text = (max: number) => z.string().trim().max(max);
const money = z.number({ error: "Enter a price." }).positive("Enter a price.").max(100_000_000);

const Input = z.object({
  id: z.string().optional(),
  name: text(80).min(1, "Give it a name."),
  categoryId: z.string().min(1, "Choose a category."),
  tagline: text(120),
  description: text(4000),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]),
  colourName: text(40).min(1, "Name the colour."),
  colourSwatch: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Pick a colour."),
  hanger: z.enum(["SHOULDER", "CLIP"]),
  cad: money,
  usd: money,
  ngn: money,
  images: z
    .array(z.object({ url: z.string().min(1).max(500), view: text(20).min(1) }))
    .max(12),
  sizes: z
    .array(z.object({ id: z.string().optional(), size: text(12).min(1, "Name every size."), stock: z.number().int().min(0).max(9999) }))
    .min(1, "Add at least one size.")
    .max(20)
    .refine((s) => new Set(s.map((x) => x.size.toUpperCase())).size === s.length, "Each size can only appear once."),
  specs: z.array(z.object({ label: text(30).min(1), value: text(80).min(1) })).max(12),
});

export type ProductInput = z.input<typeof Input>;
export type SaveResult = { ok: true; id: string } | { ok: false; error: string; field?: string };

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "piece";

const skuPart = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

/**
 * Creates or updates a product with its prices, photos, sizes and details in
 * one transaction. Stock for sizes that already exist is changed from the
 * product list (as a change, so sales aren't overwritten), not here.
 */
export async function saveProduct(raw: ProductInput): Promise<SaveResult> {
  await requireAdmin();
  const parsed = Input.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue.message, field: String(issue.path[0] ?? "") };
  }
  const p = parsed.data;
  if (p.status === "ACTIVE" && p.images.length === 0) return { ok: false, error: "Add at least one photo before putting it on the store.", field: "images" };

  const fields = {
    name: p.name,
    categoryId: p.categoryId,
    tagline: p.tagline,
    description: p.description,
    status: p.status,
    colourName: p.colourName,
    colourSwatch: p.colourSwatch.toLowerCase(),
    hanger: p.hanger,
  };

  const id = await db.$transaction(async (tx) => {
    let productId = p.id;
    let slug: string;
    if (productId) {
      const row = await tx.product.update({ where: { id: productId }, data: fields, select: { slug: true } });
      slug = row.slug;
    } else {
      // The address is fixed at creation so links in old emails keep working.
      const base = slugify(`${p.name} ${p.colourName}`);
      slug = base;
      for (let n = 2; await tx.product.findUnique({ where: { slug }, select: { id: true } }); n++) slug = `${base}-${n}`;
      const row = await tx.product.create({ data: { ...fields, slug }, select: { id: true } });
      productId = row.id;
    }

    for (const [currency, amount] of [["CAD", p.cad], ["USD", p.usd], ["NGN", p.ngn]] as const) {
      const minor = Math.round(amount * 100);
      await tx.productPrice.upsert({
        where: { productId_currency: { productId, currency } },
        create: { productId, currency, amount: minor },
        update: { amount: minor },
      });
    }

    await tx.productImage.deleteMany({ where: { productId } });
    await tx.productImage.createMany({
      data: p.images.map((img, position) => ({ productId, url: img.url, view: img.view.toUpperCase(), alt: `${p.name} in ${p.colourName}, ${img.view.toLowerCase()} view`, position })),
    });

    await tx.productSpec.deleteMany({ where: { productId } });
    await tx.productSpec.createMany({ data: p.specs.map((s, position) => ({ productId, ...s, position })) });

    const kept = p.sizes.filter((s) => s.id).map((s) => s.id!);
    await tx.variant.deleteMany({ where: { productId, id: { notIn: kept } } });
    for (const [position, s] of p.sizes.entries()) {
      if (s.id) {
        await tx.variant.update({ where: { id: s.id, productId }, data: { size: s.size, position } });
      } else {
        await tx.variant.create({ data: { productId, size: s.size, stock: s.stock, position, sku: `${skuPart(slug)}-${skuPart(s.size)}-${randomUUID().slice(0, 4).toUpperCase()}` } });
      }
    }
    return productId;
  });

  updateTag(CATALOG_TAG);
  refresh();
  return { ok: true, id };
}

export type DeleteResult = { ok: true; archived: boolean } | { ok: false; error: string };

/**
 * Deletes a product nobody has bought. One that appears in orders is taken off
 * the store instead, so its page and order history still make sense.
 */
export async function deleteProduct(id: string): Promise<DeleteResult> {
  await requireAdmin();
  const sold = await db.orderLine.count({ where: { variant: { productId: id } } });
  if (sold > 0) {
    await db.product.update({ where: { id }, data: { status: "ARCHIVED" } });
  } else {
    await db.product.delete({ where: { id } });
  }
  updateTag(CATALOG_TAG);
  return { ok: true, archived: sold > 0 };
}
