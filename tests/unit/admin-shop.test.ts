import { describe, expect, it, vi } from "vitest";
import { customerSearch } from "@/lib/admin-customers";
import { rankProducts } from "@/lib/admin-reports";
import { ghanaMonthStart, ghanaWeekStart } from "@/lib/dates";
import { countPromoUse } from "@/lib/promos";
import { parseSettings } from "@/lib/shop-settings";
import {
  lastDay,
  promoSchema,
  settingsSchema,
  zoneSchema,
  type PromoInput,
} from "@/lib/validation/admin-shop";
import { errorsByPath } from "@/lib/validation/errors";

vi.mock("@/lib/db", () => ({ db: {} }));

describe("zoneSchema", () => {
  const zone = (fee: string) =>
    zoneSchema.safeParse({ name: " Kasoa ", fee, isActive: true });

  it("stores the fee in pesewas and allows free delivery", () => {
    expect(zone("15.50").data).toMatchObject({ name: "Kasoa", fee: 1550 });
    expect(zone("0").data).toMatchObject({ fee: 0 });
  });

  it.each(["", "-5", "abc"])("refuses the fee %j", (fee) => {
    expect(zone(fee).success).toBe(false);
  });
});

describe("promoSchema", () => {
  const input: PromoInput = {
    code: " xmas 10 ",
    type: "PERCENT",
    value: "10",
    minSpend: "",
    maxUses: "",
    expiresOn: "",
    isActive: true,
  };
  const errors = (extra: Partial<PromoInput>) => {
    const result = promoSchema.safeParse({ ...input, ...extra });
    return result.success ? {} : errorsByPath(result.error);
  };

  it("tidies the code and treats empty boxes as no limit", () => {
    expect(promoSchema.parse(input)).toMatchObject({
      code: "XMAS10",
      value: 10,
      minSpend: 0,
      maxUses: null,
      expiresOn: null,
    });
  });

  it("reads a fixed amount in cedis, not as a percentage", () => {
    const fixed = { ...input, type: "FIXED", value: "150.50" };
    expect(promoSchema.parse(fixed).value).toBe(15050);
  });

  it("works until the end of the last day in Ghana", () => {
    const { expiresOn } = promoSchema.parse({
      ...input,
      expiresOn: "2090-12-31",
    });
    expect(expiresOn).toEqual(new Date("2091-01-01T00:00:00Z"));
    expect(lastDay(expiresOn)).toBe("2090-12-31");
  });

  it("refuses a day that has passed only for a new code", () => {
    expect(errors({ expiresOn: "2020-01-01" })).toHaveProperty("expiresOn");
    expect(errors({ id: "promo", expiresOn: "2020-01-01" })).toEqual({});
  });

  it("shows every mistake at once", () => {
    const wrong = { code: "a", value: "101", minSpend: "x", maxUses: "0" };
    expect(Object.keys(errors(wrong)).sort()).toEqual([
      "code",
      "maxUses",
      "minSpend",
      "value",
    ]);
  });
});

describe("settingsSchema", () => {
  const input = {
    whatsapp: "053 552 2126",
    phones: ["024 014 6205", "", "0240146205"],
    pickupAddress: "Shop 4,  Ama’s Plaza",
    lowStockThreshold: "5",
  };

  it("normalises numbers, drops empty and repeated ones, tidies the address", () => {
    expect(settingsSchema.parse(input)).toEqual({
      whatsapp: "+233535522126",
      phones: ["+233240146205"],
      pickupAddress: "Shop 4, Ama's Plaza",
      lowStockThreshold: 5,
    });
  });

  it.each([
    [["", "123", ""], "phones.1"],
    [["", "", ""], "phones.0"],
  ])("marks the wrong phone box for %j", (phones, path) => {
    const { error } = settingsSchema.safeParse({ ...input, phones });
    expect(Object.keys(errorsByPath(error!))).toEqual([path]);
  });
});

describe("parseSettings", () => {
  it("falls back to the shop's details when a setting is missing or broken", () => {
    expect(
      parseSettings([
        { key: "shop.phones", value: "oops" },
        { key: "stock.lowThreshold", value: "many" },
      ]),
    ).toEqual({
      whatsapp: "+233535522126",
      phones: ["+233206558271", "+233240146205"],
      pickupAddress: "CP Top Hill, Kasoa, Ghana",
      lowStockThreshold: 3,
    });
  });
});

describe("report dates", () => {
  it.each([
    ["2026-12-21T00:00:00Z", "2026-12-21"], // Monday
    ["2026-12-27T23:59:59Z", "2026-12-21"], // Sunday
    ["2027-01-02T10:00:00Z", "2026-12-28"], // Saturday in the next year
  ])("the week of %s starts on Monday %s", (now, monday) => {
    expect(ghanaWeekStart(new Date(now))).toEqual(new Date(monday));
  });

  it("the month starts on the 1st", () => {
    expect(ghanaMonthStart(new Date("2026-12-31T23:00:00Z"))).toEqual(
      new Date("2026-12-01"),
    );
  });
});

describe("rankProducts", () => {
  it("adds up a product's sizes and puts the most sold first", () => {
    expect(
      rankProducts([
        { id: "a", name: "A", quantity: 2 },
        { id: "b", name: "B", quantity: 4 },
        { id: "a", name: "A", quantity: 3 },
      ]).map((p) => [p.id, p.quantity]),
    ).toEqual([
      ["a", 5],
      ["b", 4],
    ]);
  });
});

describe("customerSearch", () => {
  it.each(["024 014", "+233 24 014", "24014"])("finds a number by %j", (q) => {
    expect(customerSearch(q)).toEqual({ phone: { contains: "24014" } });
  });
});

describe("countPromoUse", () => {
  const updateMany = vi.fn();
  const tx = { promoCode: { updateMany } } as never;

  it("does nothing for an order without a code", async () => {
    await countPromoUse(tx, null, 1);
    expect(updateMany).not.toHaveBeenCalled();
  });

  it("never takes the count below zero", async () => {
    await countPromoUse(tx, "promo", -1);
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: "promo", usedCount: { gt: 0 } },
      data: { usedCount: { increment: -1 } },
    });
  });
});
