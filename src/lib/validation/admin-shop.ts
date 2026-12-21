/** Delivery areas, promo codes, shop settings and the customer list. */
import { z } from "zod";
import { toPesewas } from "@/lib/money";
import { normalizeGhanaPhone } from "@/lib/phone";

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_AMOUNT = 100_000_00; // ₵100,000

const id = z.string().min(1).max(64);
export const idSchema = z.object({ id });

/** Cedis as typed ("20", "20.50") → pesewas. */
const cedis = (min: number, message: string) =>
  z.string().transform((value, ctx) => {
    try {
      const pesewas = toPesewas(value);
      if (pesewas >= min && pesewas <= MAX_AMOUNT) return pesewas;
    } catch {
      // Falls through to the message.
    }
    ctx.addIssue(message);
    return z.NEVER;
  });

const wholeNumber = (min: number, max: number, message: string) =>
  z
    .string()
    .trim()
    .regex(/^\d{1,9}$/, message)
    .transform(Number)
    .refine((n) => n >= min && n <= max, message);

const emptyIsNull = z
  .string()
  .trim()
  .transform((value) => value || null);

export const zoneSchema = z.object({
  /** Missing for a new area. */
  id: id.optional(),
  name: z
    .string()
    .trim()
    .min(2, "Enter the area's name.")
    .max(80, "Use 80 letters or fewer."),
  fee: cedis(0, "Enter the fee in cedis, like 20. Enter 0 for free delivery."),
  isActive: z.boolean(),
});
export type ZoneInput = z.input<typeof zoneSchema>;

const promoFields = {
  /** Missing for a new code. */
  id: id.optional(),
  code: z
    .string()
    .transform((value) => value.replace(/\s+/g, "").toUpperCase())
    .pipe(
      z
        .string()
        .regex(
          /^[A-Z0-9-]{3,20}$/,
          "Use 3 to 20 letters and numbers, like XMAS10.",
        ),
    ),
  minSpend: z
    .string()
    .transform((value) => value.trim() || "0")
    .pipe(cedis(0, "Enter an amount in cedis, like 100, or leave it empty.")),
  maxUses: emptyIsNull.pipe(
    wholeNumber(
      1,
      1_000_000,
      "Enter a whole number, like 50, or leave it empty.",
    ).nullable(),
  ),
  /** The last day it works. Becomes midnight at the end of that day in Ghana. */
  expiresOn: emptyIsNull.pipe(
    z.iso
      .date("Choose a day, or leave it empty.")
      .transform((day) => new Date(Date.parse(day) + DAY_MS))
      .nullable(),
  ),
  isActive: z.boolean(),
};

export const promoSchema = z
  .discriminatedUnion("type", [
    z.object({
      ...promoFields,
      type: z.literal("PERCENT"),
      value: wholeNumber(1, 100, "Enter a number from 1 to 100."),
    }),
    z.object({
      ...promoFields,
      type: z.literal("FIXED"),
      value: cedis(1, "Enter an amount in cedis, like 20."),
    }),
  ])
  .refine(({ id, expiresOn }) => id || !expiresOn || expiresOn > new Date(), {
    path: ["expiresOn"],
    message: "This day has passed. Choose a later one.",
  });
export type PromoInput = z.input<typeof promoSchema>;

/** The last day a code works, for a date box. */
export function lastDay(expiresAt: Date | null): string {
  return expiresAt
    ? new Date(expiresAt.getTime() - 1).toISOString().slice(0, 10)
    : "";
}

/** How many "Call / WhatsApp" numbers there's room for. */
export const MAX_PHONES = 3;

const phone = z.string().transform((value, ctx) => {
  const e164 = normalizeGhanaPhone(value);
  if (e164) return e164;
  ctx.addIssue("Enter a Ghana phone number, like 024 123 4567.");
  return z.NEVER;
});

export const settingsSchema = z.object({
  whatsapp: phone,
  /** Empty boxes and repeated numbers are left out. */
  phones: z
    .array(emptyIsNull.pipe(phone.nullable()))
    .max(MAX_PHONES)
    .transform((phones) => [...new Set(phones.filter((p) => p !== null))])
    .refine((phones) => phones.length > 0, {
      path: [0],
      message: "Enter at least one phone number.",
    }),
  pickupAddress: z
    .string()
    // Phone keyboards type curly quotes, which make a text message cost more.
    .transform((value) =>
      value
        .replace(/[‘’]/g, "'")
        .replace(/[“”]/g, '"')
        .replace(/[–—]/g, "-")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .pipe(
      z
        .string()
        .min(5, "Enter where customers collect their orders.")
        .max(120, "Use 120 letters or fewer."),
    ),
  lowStockThreshold: wholeNumber(0, 1000, "Enter a whole number, like 3."),
});
export type SettingsInput = z.input<typeof settingsSchema>;

const first = (value: unknown) => (Array.isArray(value) ? value[0] : value);

/** The customer list's search box and page, from the address bar. */
export const customerFiltersSchema = z.object({
  q: z.preprocess(first, z.string().trim().max(80).catch("")),
  page: z.preprocess(first, z.coerce.number().int().min(1).max(5000).catch(1)),
});
export type CustomerFilters = z.output<typeof customerFiltersSchema>;
