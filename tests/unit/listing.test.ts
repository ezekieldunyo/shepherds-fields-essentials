import { describe, expect, it } from "vitest";
import {
  applyListing,
  cardPrice,
  compareVariants,
  filterOptions,
  type ProductCardData,
} from "@/lib/listing";
import {
  parseListingParams,
  parseSearchParams,
} from "@/lib/validation/listing";

type Variant = ProductCardData["variants"][number];

const variant = (
  label: string,
  price: number,
  inStock = true,
  compareAt: number | null = null,
): Variant => ({ label, price, inStock, compareAt });

const product = (
  slug: string,
  variants: Variant[],
  extra: Partial<ProductCardData> = {},
): ProductCardData => ({
  slug,
  name: slug,
  brand: null,
  gender: "Unisex",
  categorySlug: "sneakers",
  isNew: false,
  onSale: false,
  image: null,
  variants,
  ...extra,
});

// Newest first, as the database returns them.
const products = [
  product("mid", [variant("EU 40", 20000), variant("EU 42", 20000, false)]),
  product("cheap", [variant("EU 42", 10000)], { gender: "Women" }),
  product("dear", [variant("EU 9", 30000), variant("EU 10", 35000)]),
];

const list = (params: Record<string, string | string[]>) =>
  applyListing(products, parseListingParams(params)).map((p) => p.slug);

describe("applyListing", () => {
  it("keeps newest first by default and sorts by price", () => {
    expect(list({})).toEqual(["mid", "cheap", "dear"]);
    expect(list({ sort: "price-asc" })).toEqual(["cheap", "mid", "dear"]);
    expect(list({ sort: "price-desc" })).toEqual(["dear", "mid", "cheap"]);
  });

  it("does not change the order of the list it was given", () => {
    list({ sort: "price-asc" });
    expect(products.map((p) => p.slug)).toEqual(["mid", "cheap", "dear"]);
  });

  it("filters by price range in cedis, including the limits", () => {
    expect(list({ min: "100", max: "200" })).toEqual(["mid", "cheap"]);
    expect(list({ min: "320" })).toEqual(["dear"]);
  });

  it("filters by gender", () => {
    expect(list({ gender: "Women" })).toEqual(["cheap"]);
  });

  it("needs size and stock to match on the same variant", () => {
    expect(list({ size: "EU 42" })).toEqual(["mid", "cheap"]);
    expect(list({ size: "EU 42", stock: "1" })).toEqual(["cheap"]);
  });
});

describe("parseListingParams", () => {
  it("ignores values it doesn't understand", () => {
    expect(
      parseListingParams({
        sort: "nope",
        min: "abc",
        max: "",
        stock: "yes",
        gender: "Robot",
        size: "",
        show: "-5",
      }),
    ).toEqual({
      sort: "newest",
      min: undefined,
      max: undefined,
      stock: false,
      gender: undefined,
      size: undefined,
      show: 24,
    });
  });

  it("uses the first of a repeated param", () => {
    expect(parseListingParams({ min: ["50", "90"] }).min).toBe(5000);
  });
});

describe("parseSearchParams", () => {
  it("tidies spaces and handles a missing query", () => {
    expect(parseSearchParams({ q: "  rose   oud " }).q).toBe("rose oud");
    expect(parseSearchParams({}).q).toBe("");
  });
});

describe("cardPrice", () => {
  it("shows 'from' only when variants differ in price", () => {
    expect(cardPrice(products[2])).toEqual({
      price: 30000,
      was: null,
      isFrom: true,
    });
    expect(cardPrice(products[0]).isFrom).toBe(false);
  });

  it("shows the old price only while on sale", () => {
    const variants = [variant("50ml", 15000, true, 19000)];
    expect(cardPrice(product("p", variants)).was).toBeNull();
    expect(cardPrice(product("p", variants, { onSale: true })).was).toBe(19000);
  });
});

describe("compareVariants and filterOptions", () => {
  it("orders sizes as numbers", () => {
    const sorted = [variant("EU 10", 1), variant("EU 9", 1)].sort(
      compareVariants,
    );
    expect(sorted.map((v) => v.label)).toEqual(["EU 9", "EU 10"]);
    expect(filterOptions(products, "sneakers").sizes).toEqual([
      "EU 9",
      "EU 10",
      "EU 40",
      "EU 42",
    ]);
  });

  it("offers sizes for sneakers only", () => {
    expect(filterOptions(products, "perfumes").sizes).toEqual([]);
  });
});
