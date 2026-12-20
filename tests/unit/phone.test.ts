import { describe, expect, it } from "vitest";
import {
  formatGhanaPhone,
  isGhanaPhone,
  normalizeGhanaPhone,
} from "@/lib/phone";

describe("normalizeGhanaPhone", () => {
  it.each([
    ["0240146205"],
    ["024 014 6205"],
    ["+233240146205"],
    ["233240146205"],
    ["+233 24 014 6205"],
    ["024-014-6205"],
    ["(024) 014 6205"],
    ["00233240146205"],
    ["+233 024 014 6205"], // people often keep the trunk 0 after +233
  ])("normalises %j to +233240146205", (input) => {
    expect(normalizeGhanaPhone(input)).toBe("+233240146205");
  });

  it("handles other networks", () => {
    expect(normalizeGhanaPhone("053 552 2126")).toBe("+233535522126");
    expect(normalizeGhanaPhone("020 655 8271")).toBe("+233206558271");
  });

  it.each([
    [""],
    ["abc"],
    ["024014620"], // too short
    ["02401462055"], // too long
    ["240146205"], // missing leading 0
    ["+234240146205"], // Nigeria
    ["0140146205"], // not a valid Ghana number start
    ["+233 24 014 620"],
  ])("returns null for %j", (input) => {
    expect(normalizeGhanaPhone(input)).toBeNull();
  });
});

describe("isGhanaPhone", () => {
  it("accepts local input and rejects junk", () => {
    expect(isGhanaPhone("024 014 6205")).toBe(true);
    expect(isGhanaPhone("12345")).toBe(false);
  });
});

describe("formatGhanaPhone", () => {
  it("writes the number the local way, and reads back the same", () => {
    const text = formatGhanaPhone("+233240146205");
    expect(text).toBe("024\u00a0014\u00a06205");
    expect(normalizeGhanaPhone(text)).toBe("+233240146205");
  });
});
