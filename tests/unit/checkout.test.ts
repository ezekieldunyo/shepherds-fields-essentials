import { describe, expect, it } from "vitest";
import { fieldErrors, orderSchema } from "@/lib/validation/checkout";

const order = {
  lines: [{ variantId: "v1", quantity: 1 }],
  checkoutId: "0123456789abcdef0123456789abcdef",
  fulfillment: "PICKUP",
  name: " Ama Mensah ",
  phone: "024 014 6205",
  marketingOptIn: false,
  paymentMethod: "CASH_ON_DELIVERY",
};

const errorsFor = (extra: object) => {
  const result = orderSchema.safeParse({ ...order, ...extra });
  return result.success ? {} : fieldErrors(result.error);
};

describe("orderSchema", () => {
  it("tidies the name and stores the phone in E.164", () => {
    expect(orderSchema.parse({ ...order, notes: "  " })).toMatchObject({
      name: "Ama Mensah",
      phone: "+233240146205",
      notes: undefined,
    });
  });

  it("drops prices and totals sent by the browser", () => {
    const parsed = orderSchema.parse({
      ...order,
      total: 1,
      deliveryFee: 0,
      lines: [{ variantId: "v1", quantity: 1, unitPrice: 1 }],
    });
    expect(parsed).not.toHaveProperty("total");
    expect(parsed).not.toHaveProperty("deliveryFee");
    expect(parsed.lines).toEqual([{ variantId: "v1", quantity: 1 }]);
  });

  it("needs an area and address for delivery only", () => {
    expect(errorsFor({})).toEqual({});
    expect(errorsFor({ fulfillment: "DELIVERY", address: " " })).toEqual({
      zoneId: "Choose your area.",
      address: "Enter your address or a landmark near you.",
    });
  });

  it("reports every mistake at once", () => {
    expect(
      errorsFor({ name: "", phone: "12345", fulfillment: "DELIVERY" }),
    ).toEqual({
      name: "Enter your name.",
      phone: "Enter a Ghana phone number, like 024 123 4567.",
      zoneId: "Choose your area.",
      address: "Enter your address or a landmark near you.",
    });
  });

  it.each([0, -1, 1.5, 100])("rejects a quantity of %d", (quantity) => {
    const lines = [{ variantId: "v1", quantity }];
    expect(errorsFor({ lines })).toHaveProperty("lines");
  });

  it("rejects an empty cart and input that isn't a form", () => {
    expect(errorsFor({ lines: [] })).toEqual({ lines: "Your cart is empty." });
    expect(orderSchema.safeParse(undefined).success).toBe(false);
  });
});
