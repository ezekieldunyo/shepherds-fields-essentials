import { describe, expect, it } from "vitest";
import { isGhanaPhone, normalizeGhanaPhone } from "@/lib/phone";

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
