"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/lib/db";

import { requireCustomer } from "./auth";

const text = (msg: string, max = 120) => z.string().trim().min(1, msg).max(max);
const optional = (max = 120) => z.string().trim().max(max).optional().transform((v) => v || null);

const AddressInput = z.object({
  firstName: text("Enter a first name.", 60),
  lastName: text("Enter a last name.", 60),
  line1: text("Enter the street address.", 160),
  line2: optional(160),
  city: text("Enter the city.", 80),
  region: text("Enter the state, province or region.", 80),
  postalCode: optional(20),
  countryCode: z.string().length(2, "Choose a country."),
  phone: z.string().trim().min(6, "Enter a phone number the courier can call.").max(30),
  isDefault: z.boolean().default(false),
});

export type AddressState = { fields?: Record<string, string> };

export async function saveAddress(id: string | null, _: AddressState, form: FormData): Promise<AddressState> {
  const customer = await requireCustomer();
  const parsed = AddressInput.safeParse({ ...Object.fromEntries(form), isDefault: form.get("isDefault") === "on" });
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) fields[String(i.path[0])] ??= i.message;
    return { fields };
  }
  const data = parsed.data;
  await db.$transaction(async (tx) => {
    const count = await tx.address.count({ where: { userId: customer.id } });
    const isDefault = data.isDefault || count === 0 || (id !== null && count === 1);
    if (isDefault) await tx.address.updateMany({ where: { userId: customer.id }, data: { isDefault: false } });
    if (id) await tx.address.update({ where: { id, userId: customer.id }, data: { ...data, isDefault } });
    else await tx.address.create({ data: { ...data, isDefault, userId: customer.id } });
  });
  redirect("/account#addresses");
}

export async function deleteAddress(id: string) {
  const customer = await requireCustomer();
  await db.$transaction(async (tx) => {
    const gone = await tx.address.delete({ where: { id, userId: customer.id } });
    if (gone.isDefault) {
      const next = await tx.address.findFirst({ where: { userId: customer.id }, orderBy: { createdAt: "desc" } });
      if (next) await tx.address.update({ where: { id: next.id }, data: { isDefault: true } });
    }
  });
  refresh();
}

export async function makeDefaultAddress(id: string) {
  const customer = await requireCustomer();
  await db.$transaction([
    db.address.updateMany({ where: { userId: customer.id }, data: { isDefault: false } }),
    db.address.update({ where: { id, userId: customer.id }, data: { isDefault: true } }),
  ]);
  refresh();
}
