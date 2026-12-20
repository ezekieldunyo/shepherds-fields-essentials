import { describe, expect, it } from "vitest";
import {
  mergeLines,
  priceCart,
  type PricingPromo,
  type PricingVariant,
} from "@/lib/pricing";

const now = new Date("2026-12-20T12:00:00Z");

const variant = (
  id: string,
  price: number,
  extra: Partial<PricingVariant> = {},
): PricingVariant => ({
  id,
  label: "100ml",
  price,
  compareAt: null,
  stock: 10,
  isActive: true,
  product: {
    slug: id,
    name: id,
    isActive: true,
    onSale: false,
    category: { slug: "perfumes" },
    images: [],
  },
  ...extra,
});

const promo = (extra: Partial<PricingPromo> = {}): PricingPromo => ({
  id: "promo",
  code: "SAVE",
  type: "PERCENT",
  value: 10,
  minSpend: 0,
  maxUses: null,
  usedCount: 0,
  expiresAt: null,
  isActive: true,
  ...extra,
});

/** Two items at ₵150 each (₵300), picked up, unless changed. */
const price = (extra: Partial<Parameters<typeof priceCart>[0]> = {}) =>
  priceCart({
    lines: [{ variantId: "oud", quantity: 2 }],
    variants: [variant("oud", 15000)],
    fulfillment: "PICKUP",
    zone: null,
    promo: null,
    now,
    ...extra,
  });

const withPromo = (extra: Partial<PricingPromo>) =>
  price({ promoCode: "SAVE", promo: promo(extra) });

describe("priceCart lines", () => {
  it("adds up database prices times quantity", () => {
    const quote = price({
      lines: [
        { variantId: "oud", quantity: 2 },
        { variantId: "gel", quantity: 3 },
      ],
      variants: [variant("gel", 4550), variant("oud", 15000)],
    });
    expect(quote.lines.map((l) => l.lineTotal)).toEqual([30000, 13650]);
    expect(quote).toMatchObject({
      subtotal: 43650,
      discount: 0,
      deliveryFee: 0,
      total: 43650,
      canCheckout: true,
    });
  });

  it("ignores a price sent by the browser", () => {
    const tampered = { variantId: "oud", quantity: 1, price: 1, unitPrice: 1 };
    expect(price({ lines: [tampered] }).total).toBe(15000);
  });

  it.each([
    ["out", { stock: 0 }, null],
    ["short", { stock: 1 }, 1],
    ["unavailable", { isActive: false }, null],
  ] as const)(
    "marks a line as %s and leaves it out of the total",
    (issue, extra, left) => {
      const quote = price({ variants: [variant("oud", 15000, extra)] });
      expect(quote.lines[0]).toMatchObject({ issue, left });
      expect(quote).toMatchObject({ subtotal: 0, canCheckout: false });
    },
  );

  it("marks items of a hidden product and unknown ids as unavailable", () => {
    const hidden = variant("oud", 15000);
    hidden.product.isActive = false;
    expect(price({ variants: [hidden] }).lines[0].issue).toBe("unavailable");
    expect(price({ variants: [] }).lines[0].issue).toBe("unavailable");
  });

  it("allows buying the last ones", () => {
    const quote = price({ variants: [variant("oud", 15000, { stock: 2 })] });
    expect(quote.canCheckout).toBe(true);
    expect(quote.lines[0]).toMatchObject({ issue: null, left: 2 });
  });

  it("doesn't allow checkout with an empty cart", () => {
    expect(price({ lines: [] }).canCheckout).toBe(false);
  });
});

describe("priceCart delivery", () => {
  const zone = { id: "z", fee: 1500, isActive: true };

  it("adds the area's fee for delivery only", () => {
    expect(price({ fulfillment: "DELIVERY", zone })).toMatchObject({
      deliveryFee: 1500,
      total: 31500,
    });
    expect(price({ fulfillment: "PICKUP", zone }).deliveryFee).toBe(0);
  });

  it("has no fee yet without an active area", () => {
    const closed = { ...zone, isActive: false };
    expect(price({ fulfillment: "DELIVERY" }).deliveryFee).toBeNull();
    expect(
      price({ fulfillment: "DELIVERY", zone: closed }).deliveryFee,
    ).toBeNull();
  });
});

describe("priceCart promo codes", () => {
  it("takes a percentage off, rounded down to whole pesewas", () => {
    const quote = price({
      lines: [{ variantId: "oud", quantity: 1 }],
      variants: [variant("oud", 999)],
      promoCode: "SAVE",
      promo: promo({ value: 15 }),
    });
    expect(quote).toMatchObject({
      discount: 149, // 149.85
      total: 850,
      promoCode: "SAVE",
      promoError: null,
    });
  });

  it("takes a fixed amount off", () => {
    expect(withPromo({ type: "FIXED", value: 5000 })).toMatchObject({
      discount: 5000,
      total: 25000,
    });
  });

  it("never discounts more than the subtotal, and never the delivery", () => {
    const quote = price({
      fulfillment: "DELIVERY",
      zone: { id: "z", fee: 1500, isActive: true },
      promoCode: "SAVE",
      promo: promo({ type: "FIXED", value: 99999 }),
    });
    expect(quote).toMatchObject({ discount: 30000, total: 1500 });
  });

  it("needs the minimum spend, counting it exactly", () => {
    expect(withPromo({ minSpend: 30000 }).discount).toBe(3000);
    expect(withPromo({ minSpend: 30001 })).toMatchObject({
      discount: 0,
      total: 30000,
      promoCode: null,
      promoError: "Spend at least ₵300.01 on items to use this code.",
    });
  });

  it("stops at the expiry time", () => {
    const later = new Date(now.getTime() + 1);
    expect(withPromo({ expiresAt: later }).discount).toBe(3000);
    expect(withPromo({ expiresAt: now })).toMatchObject({
      discount: 0,
      promoError: "This promo code has expired.",
    });
  });

  it("stops at the usage limit", () => {
    expect(withPromo({ maxUses: 5, usedCount: 4 }).discount).toBe(3000);
    expect(withPromo({ maxUses: 5, usedCount: 5 })).toMatchObject({
      discount: 0,
      promoError: "This promo code has been fully used.",
    });
  });

  it("rejects codes that are switched off or don't exist", () => {
    const message = "This promo code isn't valid.";
    expect(withPromo({ isActive: false }).promoError).toBe(message);
    expect(price({ promoCode: "NOPE" }).promoError).toBe(message);
  });

  it("shows no error when no code was typed", () => {
    expect(price().promoError).toBeNull();
  });
});

describe("mergeLines", () => {
  it("joins repeated items so stock is checked on the full quantity", () => {
    expect(
      mergeLines([
        { variantId: "a", quantity: 2 },
        { variantId: "b", quantity: 1 },
        { variantId: "a", quantity: 3 },
      ]),
    ).toEqual([
      { variantId: "a", quantity: 5 },
      { variantId: "b", quantity: 1 },
    ]);
  });
});
