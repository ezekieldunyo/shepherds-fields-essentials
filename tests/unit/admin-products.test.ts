import { describe, expect, it } from "vitest";
import { signParams } from "@/lib/cloudinary-upload";
import { ghanaDayStart } from "@/lib/dates";
import { fitWithin } from "@/lib/photos";
import { freeSlug, slugify } from "@/lib/slug";
import { stockChange } from "@/lib/stock";
import {
  adjustStockSchema,
  productSchema,
  type ProductInput,
} from "@/lib/validation/admin-products";
import { errorsByPath } from "@/lib/validation/errors";

const variant: ProductInput["variants"][number] = {
  label: "50ml",
  price: "1,250.50",
  compareAt: "",
  sku: "",
  stock: "4",
  isActive: true,
};
const product: ProductInput = {
  name: " Rose Mist ",
  categoryId: "c1",
  brand: "",
  description: "",
  gender: "",
  isNew: true,
  onSale: false,
  isActive: true,
  photos: ["products/photos/abc123", "products/mini-bag/0f"],
  variants: [variant],
  removedVariantIds: [],
};

function errors(change: Partial<ProductInput>) {
  const result = productSchema.safeParse({ ...product, ...change });
  return result.success ? {} : errorsByPath(result.error);
}

describe("productSchema", () => {
  it("turns cedis into pesewas and empty boxes into nothing", () => {
    expect(productSchema.parse(product)).toMatchObject({
      name: "Rose Mist",
      brand: null,
      gender: null,
      variants: [{ price: 125_050, compareAt: null, sku: null, stock: 4 }],
    });
  });

  it.each(["", "abc", "0", "-5", "1.999", "100001"])(
    "refuses the price %j",
    (price) => {
      expect(errors({ variants: [{ ...variant, price }] })).toHaveProperty([
        "variants.0.price",
      ]);
    },
  );

  it.each(["", "2.5", "-1", "many"])("refuses the stock %j", (stock) => {
    expect(errors({ variants: [{ ...variant, stock }] })).toHaveProperty([
      "variants.0.stock",
    ]);
  });

  it("reports every empty box at once", () => {
    const empty = { ...variant, label: "", price: "", stock: "" };
    expect(Object.keys(errors({ name: "", variants: [empty] })).sort()).toEqual(
      ["name", "variants.0.label", "variants.0.price", "variants.0.stock"],
    );
  });

  it("ignores stock sent for a size that's already saved", () => {
    const saved = { ...variant, id: "v1", stock: "999" };
    expect(
      productSchema.parse({ ...product, variants: [saved] }).variants[0].stock,
    ).toBe(0);
  });

  it("wants the old price above the price now", () => {
    expect(
      errors({ variants: [{ ...variant, price: "50", compareAt: "50" }] }),
    ).toHaveProperty(["variants.0.compareAt"]);
  });

  it("refuses the same size or code twice", () => {
    const found = errors({
      variants: [
        { ...variant, sku: "A1" },
        { ...variant, label: "50ML", sku: "a1" },
      ],
    });
    expect(Object.keys(found)).toEqual(["variants.1.label", "variants.1.sku"]);
  });

  it("needs a size, and only takes photos from this shop's folder", () => {
    expect(errors({ variants: [] })).toHaveProperty(["variants"]);
    expect(errors({ photos: ["other/x"] })).toHaveProperty(["photos.0"]);
    expect(errors({ photos: ["products/../x"] })).toHaveProperty(["photos.0"]);
  });
});

describe("stock changes", () => {
  it("adds new stock or sets what was counted", () => {
    expect(stockChange("add", 5, 3)).toBe(5);
    expect(stockChange("set", 5, 3)).toBe(2);
    expect(stockChange("set", 0, 3)).toBe(-3);
  });

  it("can set stock to 0 but not add 0", () => {
    const input = { variantId: "v1", quantity: "0", note: "" };
    expect(adjustStockSchema.safeParse({ ...input, kind: "set" }).success).toBe(
      true,
    );
    expect(adjustStockSchema.safeParse({ ...input, kind: "add" }).success).toBe(
      false,
    );
  });
});

describe("slugs", () => {
  it.each([
    ["Shea & Honey 500ml", "shea-honey-500ml"],
    ["Ladies' Café Bag!", "ladies-cafe-bag"],
    ["₵₵₵", "product"],
  ])("%j becomes %j", (name, slug) => {
    expect(slugify(name)).toBe(slug);
  });

  it("numbers a slug that's taken", () => {
    expect(freeSlug("bag", [])).toBe("bag");
    expect(freeSlug("bag", ["bag", "bag-2", "bag-pink"])).toBe("bag-3");
  });
});

it("signs uploads the way Cloudinary's docs show", () => {
  expect(
    signParams(
      {
        timestamp: "1315060510",
        public_id: "sample_image",
        eager: "w_400,h_300,c_pad|w_260,h_200,c_crop",
      },
      "abcd",
    ),
  ).toBe("bfd09f95f331f558cbd1320e67aa8d488770583e");
});

it("shrinks photos without stretching or enlarging them", () => {
  expect(fitWithin(4000, 3000)).toEqual({ width: 1600, height: 1200 });
  expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
});

it("starts the day at midnight in Ghana", () => {
  const now = new Date("2026-12-21T23:30:00Z");
  expect(ghanaDayStart(now).toISOString()).toBe("2026-12-21T00:00:00.000Z");
  expect(ghanaDayStart(now, 6).toISOString()).toBe("2026-12-15T00:00:00.000Z");
});
