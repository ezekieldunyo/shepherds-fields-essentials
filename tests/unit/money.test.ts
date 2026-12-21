import { describe, expect, it } from "vitest";
import { formatGHS, toCedisInput, toPesewas } from "@/lib/money";

describe("formatGHS", () => {
  it("formats pesewas as cedis with two decimals", () => {
    expect(formatGHS(0)).toBe("₵0.00");
    expect(formatGHS(5)).toBe("₵0.05");
    expect(formatGHS(250)).toBe("₵2.50");
    expect(formatGHS(15000)).toBe("₵150.00");
  });

  it("groups thousands with commas", () => {
    expect(formatGHS(123456)).toBe("₵1,234.56");
    expect(formatGHS(100000000)).toBe("₵1,000,000.00");
  });

  it("puts the minus sign before the cedi sign", () => {
    expect(formatGHS(-1050)).toBe("-₵10.50");
  });

  it("rejects non-integer amounts", () => {
    expect(() => formatGHS(10.5)).toThrow(RangeError);
    expect(() => formatGHS(Number.NaN)).toThrow(RangeError);
  });
});

describe("toPesewas", () => {
  it.each([
    ["150", 15000],
    ["150.5", 15050],
    ["150.50", 15050],
    ["0.05", 5],
    [".5", 50],
    ["0", 0],
    ["1,250.00", 125000],
    [" ₵ 45 ", 4500],
    ["GH₵12.30", 1230],
    ["GHS 12.30", 1230],
  ])("converts %j to %i pesewas", (input, expected) => {
    expect(toPesewas(input)).toBe(expected);
  });

  it("does not suffer float rounding errors", () => {
    expect(toPesewas("0.29")).toBe(29);
    expect(toPesewas("19.99")).toBe(1999);
    expect(toPesewas("1.10")).toBe(110);
  });

  it.each(["", "  ", "abc", "1.234", "-5", "12.3.4", "1,2,3.00x", "₵", "."])(
    "rejects %j",
    (input) => {
      expect(() => toPesewas(input)).toThrow(RangeError);
    },
  );
});

describe("toCedisInput", () => {
  it.each([
    [15000, "150"],
    [15050, "150.50"],
    [123456, "1234.56"],
  ])("%i pesewas shows as %j and reads back the same", (pesewas, text) => {
    expect(toCedisInput(pesewas)).toBe(text);
    expect(toPesewas(text)).toBe(pesewas);
  });
});
