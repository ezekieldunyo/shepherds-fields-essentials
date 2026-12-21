import { z } from "zod";

import { toPesewas } from "@/lib/money";
import { MAX_PHOTOS } from "@/lib/photos";

/** Every photo this shop uploads lives here. */
const PHOTO_ID = /^products\/[\w-]+(?:\/[\w-]+)*$/;
const MAX_STOCK = 100_000;
const MAX_PRICE = 100_000_00; // ₵100,000

const id = z.string().min(1).max(64);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use ${max} letters or fewer.`)
    .transform((value) => value || null);

/** Cedis as typed ("150", "1,250.50") → pesewas. */
function readPrice(value: string, ctx: z.RefinementCtx): number {
  try {
    const pesewas = toPesewas(value);
    if (pesewas > 0 && pesewas <= MAX_PRICE) return pesewas;
  } catch {
    // Falls through to the message.
  }
  ctx.addIssue("Enter a price in cedis, like 150 or 150.50.");
  return z.NEVER;
}

const price = z.string().transform(readPrice);

const wholeNumber = z
  .string()
  .trim()
  .regex(/^\d+$/, "Enter a whole number, like 5.")
  .transform(Number)
  .refine((n) => n <= MAX_STOCK, "This number is too big.");

const variantSchema = z
  .object({
    /** Missing for a size that hasn't been saved yet. */
    id: id.optional(),
    label: z
      .string()
      .trim()
      .min(1, "Enter a size or colour, like 100ml.")
      .max(40, "Use 40 letters or fewer."),
    price,
    compareAt: z
      .string()
      .trim()
      .transform((value, ctx) => (value ? readPrice(value, ctx) : null)),
    sku: optionalText(60),
    isActive: z.boolean(),
    /** Only used for a new size. Later changes go through `adjustStock`. */
    stock: z.string(),
  })
  .refine(({ id, stock }) => id || wholeNumber.safeParse(stock).success, {
    path: ["stock"],
    message: "Enter how many you have, like 5.",
    // Also check this while another box is wrong, to show every mistake at once.
    when: ({ value }) => typeof value === "object" && value !== null,
  })
  .transform((variant, ctx) => {
    if (variant.compareAt !== null && variant.compareAt <= variant.price) {
      ctx.addIssue({
        code: "custom",
        path: ["compareAt"],
        message: "The old price must be higher than the price now.",
      });
    }
    return { ...variant, stock: variant.id ? 0 : Number(variant.stock) };
  });

export const productSchema = z
  .object({
    /** Missing for a new product. */
    id: id.optional(),
    name: z
      .string()
      .trim()
      .min(2, "Enter the product's name.")
      .max(120, "Use 120 letters or fewer."),
    categoryId: z.string().min(1, "Choose a category.").max(64),
    brand: optionalText(60),
    description: z.string().trim().max(3000, "Use 3000 letters or fewer."),
    gender: z.enum(["", "Women", "Men", "Unisex"]).transform((v) => v || null),
    isNew: z.boolean(),
    onSale: z.boolean(),
    isActive: z.boolean(),
    /** Cloudinary ids in the order they show. The first is the main photo. */
    photos: z
      .array(z.string().max(200).regex(PHOTO_ID))
      .max(MAX_PHOTOS, `Use ${MAX_PHOTOS} photos or fewer.`)
      .refine((ids) => new Set(ids).size === ids.length),
    variants: z
      .array(variantSchema)
      .min(1, "Add at least one size or colour with a price.")
      .max(40, "Use 40 sizes or fewer."),
    removedVariantIds: z.array(id).max(100),
  })
  .superRefine(({ variants }, ctx) => {
    const seen = { label: new Set<string>(), sku: new Set<string>() };
    variants.forEach((variant, index) => {
      for (const key of ["label", "sku"] as const) {
        const value = variant[key]?.toLowerCase();
        if (!value) continue;
        if (seen[key].has(value)) {
          ctx.addIssue({
            code: "custom",
            path: ["variants", index, key],
            message: "This is already used above.",
          });
        }
        seen[key].add(value);
      }
    });
  });

export type ProductInput = z.input<typeof productSchema>;
export type ProductData = z.output<typeof productSchema>;

export const productIdSchema = z.object({ id });

export const adjustStockSchema = z
  .object({
    variantId: id,
    kind: z.enum(["add", "set"]),
    quantity: wholeNumber,
    note: optionalText(200),
  })
  .refine(({ kind, quantity }) => kind === "set" || quantity > 0, {
    path: ["quantity"],
    message: "Enter how many you're adding, like 5.",
  });

export type AdjustStockInput = z.input<typeof adjustStockSchema>;

const first = (value: unknown) => (Array.isArray(value) ? value[0] : value);

/** The product list's search box and page, from the address bar. */
export const productFiltersSchema = z.object({
  q: z.preprocess(first, z.string().trim().max(80).catch("")),
  low: z.preprocess(first, z.literal("1").optional().catch(undefined)),
  page: z.preprocess(first, z.coerce.number().int().min(1).max(5000).catch(1)),
});
export type ProductFilters = z.output<typeof productFiltersSchema>;
