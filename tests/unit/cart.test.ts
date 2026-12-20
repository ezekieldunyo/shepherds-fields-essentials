import { describe, expect, it } from "vitest";
import {
  addLine,
  countItems,
  MAX_LINES,
  MAX_QUANTITY,
  parseCart,
  removeLine,
  setQuantity,
} from "@/lib/cart";

describe("cart lines", () => {
  it("adds up the quantity when the item is already there", () => {
    const lines = addLine(addLine(addLine([], "a"), "b"), "a");
    expect(lines).toEqual([
      { variantId: "a", quantity: 2 },
      { variantId: "b", quantity: 1 },
    ]);
    expect(countItems(lines)).toBe(3);
  });

  it("keeps quantities between 1 and the limit", () => {
    const lines = addLine([], "a");
    expect(setQuantity(lines, "a", 0)[0].quantity).toBe(1);
    expect(setQuantity(lines, "a", 1000)[0].quantity).toBe(MAX_QUANTITY);
  });

  it("stops at the most lines a cart can hold", () => {
    let lines = addLine([], "0");
    for (let i = 1; i <= MAX_LINES; i++) lines = addLine(lines, String(i));
    expect(lines).toHaveLength(MAX_LINES);
  });

  it("removes a line", () => {
    expect(removeLine(addLine([], "a"), "a")).toEqual([]);
  });
});

describe("parseCart", () => {
  it("handles nothing saved and damaged data", () => {
    expect(parseCart(null)).toEqual([]);
    expect(parseCart("{oops")).toEqual([]);
    expect(parseCart('{"a":1}')).toEqual([]);
  });

  it("keeps only ids and quantities, and drops bad lines", () => {
    const saved = JSON.stringify([
      { variantId: "a", quantity: 2, price: 1 },
      { variantId: "b", quantity: 0 },
      { variantId: "c", quantity: 1.5 },
      { variantId: 5, quantity: 1 },
      null,
      { variantId: "a", quantity: 1 },
    ]);
    expect(parseCart(saved)).toEqual([{ variantId: "a", quantity: 3 }]);
  });
});
