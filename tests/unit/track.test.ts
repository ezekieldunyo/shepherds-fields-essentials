import { beforeEach, describe, expect, it, vi } from "vitest";
import { accessToken, phoneFromToken } from "@/lib/order-access";
import { orderTimeline } from "@/lib/orders";
import { normalizeOrderNumber } from "@/lib/validation/track";
import { trackOrder } from "@/server/actions/track";

const mocks = vi.hoisted(() => ({
  findOrder: vi.fn(),
  countTry: vi.fn(),
  setCookie: vi.fn(),
}));
vi.mock("@/lib/db", () => ({
  db: { order: { findFirst: mocks.findOrder }, $queryRaw: mocks.countTry },
}));
vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "1.2.3.4" }),
  cookies: async () => ({ set: mocks.setCookie }),
}));

const PHONE = "+233240146205";
const ORDER = "SFE-24A7K9";

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("AUTH_SECRET", "test-secret");
  mocks.countTry.mockResolvedValue([{ count: 1 }]);
});

describe("normalizeOrderNumber", () => {
  it.each([
    ORDER,
    "sfe-24a7k9",
    " SFE 24A7K9 ",
    "SFE24A7K9",
    "24a7k9",
    "#SFE–24A7K9",
  ])("understands %s", (input) => {
    expect(normalizeOrderNumber(input)).toBe(ORDER);
  });

  it("keeps a code that itself starts with SFE", () => {
    expect(normalizeOrderNumber("SFE234")).toBe("SFE-SFE234");
    expect(normalizeOrderNumber("SFE-SFE234")).toBe("SFE-SFE234");
  });

  it.each(["", "SFE", "24A7K", "SFE-24A7K99", "hello there"])(
    "rejects %j",
    (input) => expect(normalizeOrderNumber(input)).toBeNull(),
  );
});

describe("order access cookie", () => {
  it("opens the order it was made for", () => {
    expect(phoneFromToken(ORDER, accessToken(ORDER, PHONE))).toBe(PHONE);
  });

  it("doesn't open another order", () => {
    expect(phoneFromToken("SFE-24A7K8", accessToken(ORDER, PHONE))).toBeNull();
  });

  it("can't be made up or changed", () => {
    const signature = accessToken(ORDER, PHONE).split(".")[1];
    for (const token of [
      "",
      PHONE,
      `${PHONE}.`,
      `${PHONE}.x`,
      `+233200000000.${signature}`,
    ]) {
      expect(phoneFromToken(ORDER, token)).toBeNull();
    }
  });
});

describe("trackOrder", () => {
  const track = (orderNumber: string, phone: string) => {
    const form = new FormData();
    form.set("orderNumber", orderNumber);
    form.set("phone", phone);
    return trackOrder(null, form);
  };

  it("opens the order when both match", async () => {
    mocks.findOrder.mockResolvedValue({ id: "1" });
    await expect(track("sfe 24a7k9", "024 014 6205")).rejects.toThrow(
      "NEXT_REDIRECT",
    );
    expect(mocks.findOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { orderNumber: ORDER, customer: { phone: PHONE } },
      }),
    );
    expect(mocks.setCookie).toHaveBeenCalledWith(
      "sfe_order",
      accessToken(ORDER, PHONE),
      expect.objectContaining({ httpOnly: true, path: `/order/${ORDER}` }),
    );
  });

  it("gives one general answer when they don't", async () => {
    mocks.findOrder.mockResolvedValue(null);
    const result = await track(ORDER, "0240146205");
    expect(result.errors).toBeUndefined();
    expect(result.message).toContain("order number and phone number");
    expect(mocks.setCookie).not.toHaveBeenCalled();
  });

  it("doesn't look anything up after too many tries", async () => {
    mocks.countTry.mockResolvedValue([{ count: 1000 }]);
    const result = await track(ORDER, "0240146205");
    expect(result.message).toContain("Too many tries");
    expect(mocks.findOrder).not.toHaveBeenCalled();
  });

  it("explains typing mistakes without counting a try", async () => {
    const result = await track("123", "123");
    expect(Object.keys(result.errors ?? {})).toEqual(["orderNumber", "phone"]);
    expect(mocks.countTry).not.toHaveBeenCalled();
  });
});

describe("orderTimeline", () => {
  const steps = (...args: Parameters<typeof orderTimeline>) =>
    orderTimeline(...args).map(({ label, state }) => `${label}: ${state}`);

  it("shows how far a delivery has got", () => {
    expect(
      steps({ status: "OUT_FOR_DELIVERY", fulfillment: "DELIVERY" }),
    ).toEqual([
      "Order placed: done",
      "Confirmed: done",
      "Out for delivery: current",
      "Delivered: next",
    ]);
  });

  it("uses pickup words for pickup, and finishes", () => {
    expect(steps({ status: "COMPLETED", fulfillment: "PICKUP" })).toEqual([
      "Order placed: done",
      "Confirmed: done",
      "Ready for pickup: done",
      "Picked up: done",
    ]);
  });

  it("stops at cancelled", () => {
    expect(steps({ status: "CANCELLED", fulfillment: "PICKUP" })).toEqual([
      "Order placed: done",
      "Cancelled: current",
    ]);
  });
});
