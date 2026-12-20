import { z } from "zod";
import { toPesewas } from "@/lib/money";

export const PAGE_SIZE = 24;

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
] as const;

export const GENDERS = ["Women", "Men", "Unisex"] as const;

export type SearchParams = Record<string, string | string[] | undefined>;

/** A repeated param (?q=a&q=b) uses its first value. */
const first = (value: unknown) => (Array.isArray(value) ? value[0] : value);

/** Cedis typed by the customer → pesewas. Anything invalid is ignored. */
const cedis = z
  .preprocess(first, z.string())
  .transform((value, ctx) => {
    try {
      return toPesewas(value);
    } catch {
      ctx.addIssue("Not a valid amount");
      return z.NEVER;
    }
  })
  .optional()
  .catch(undefined);

const show = z
  .preprocess(first, z.coerce.number().int().min(PAGE_SIZE).max(5000))
  .catch(PAGE_SIZE);

/**
 * Category page URL params. Bad values fall back to "no filter" so an old or
 * mistyped link still shows products instead of an error.
 */
const listingSchema = z.object({
  sort: z
    .preprocess(first, z.enum(["newest", "price-asc", "price-desc"]))
    .catch("newest"),
  min: cedis,
  max: cedis,
  stock: z
    .preprocess(first, z.literal("1"))
    .transform(() => true)
    .catch(false),
  gender: z.preprocess(first, z.enum(GENDERS)).optional().catch(undefined),
  size: z
    .preprocess(first, z.string().trim().min(1).max(40))
    .optional()
    .catch(undefined),
  show,
});

export type ListingFilters = z.infer<typeof listingSchema>;

export function parseListingParams(params: SearchParams): ListingFilters {
  return listingSchema.parse(params);
}

const searchSchema = z.object({
  q: z
    .preprocess(first, z.string())
    .transform((value) => value.trim().replace(/\s+/g, " ").slice(0, 80))
    .catch(""),
  show,
});

export type SearchQuery = z.infer<typeof searchSchema>;

export function parseSearchParams(params: SearchParams): SearchQuery {
  return searchSchema.parse(params);
}
