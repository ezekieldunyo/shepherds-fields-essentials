import { describe, expect, it } from "vitest";
import { stockStatus } from "@/lib/stock";

describe("stockStatus", () => {
  it.each([
    [0, "out"],
    [-1, "out"],
    [1, "low"],
    [3, "low"],
    [4, "in"],
  ])("with a threshold of 3, %i in stock is %j", (stock, expected) => {
    expect(stockStatus(stock, 3)).toBe(expected);
  });
});
