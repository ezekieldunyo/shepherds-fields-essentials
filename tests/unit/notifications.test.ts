import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  notifyOrder,
  orderSms,
  type OrderEvent,
  type SmsOrder,
} from "@/lib/notifications";

const { findFirstOrThrow, sendSms, shop } = vi.hoisted(() => ({
  shop: {
    whatsapp: "+233535522126",
    pickupAddress: "CP Top Hill, Kasoa, Ghana",
  },
  findFirstOrThrow: vi.fn(),
  sendSms: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ db: { order: { findFirstOrThrow } } }));
vi.mock("@/lib/shop-settings", () => ({ readShopSettings: async () => shop }));
vi.mock("@/lib/sms", () => ({ sendSms }));
// A realistic live address, so the length check means something.
vi.mock("@/lib/site", async (original) => ({
  ...(await original<typeof import("@/lib/site")>()),
  absoluteUrl: (path: string) => `https://shepherdsfields.com${path}`,
}));

const order: SmsOrder = {
  orderNumber: "SFE-24A7K9",
  paymentStatus: "UNPAID",
  fulfillment: "DELIVERY",
  total: 125_000,
};
const paid: SmsOrder = { ...order, paymentStatus: "PAID" };
const pickup: SmsOrder = { ...order, fulfillment: "PICKUP" };

describe("orderSms", () => {
  it.each<[OrderEvent, SmsOrder, string]>([
    ["RECEIVED", order, "Pay GHS 1,250.00 on delivery"],
    ["RECEIVED", pickup, "Pay GHS 1,250.00 at pickup"],
    ["CONFIRMED", paid, "is confirmed"],
    ["PAID_ON_HOLD", paid, "We'll call you"],
    ["OUT_FOR_DELIVERY", order, "Please have GHS 1,250.00 ready"],
    ["READY_FOR_PICKUP", pickup, "ready at CP Top Hill"],
    ["COMPLETED", paid, "is complete"],
    ["CANCELLED", order, "Call 053 552 2126"],
  ])("%s: one SMS with order number and link", (event, input, text) => {
    const message = orderSms(event, input, shop)!;
    expect(message).toContain(text);
    expect(message).toContain("SFE-24A7K9");
    expect(message).toContain(
      "Track: https://shepherdsfields.com/order/SFE-24A7K9",
    );
    // Plain characters only, and short enough for a single SMS.
    expect(message).toMatch(/^[\x20-\x7e]+$/);
    expect(message.length).toBeLessThanOrEqual(160);
  });

  it("doesn't ask for money that's already paid", () => {
    expect(orderSms("OUT_FOR_DELIVERY", paid, shop)).not.toContain("GHS");
    expect(orderSms("READY_FOR_PICKUP", paid, shop)).not.toContain("GHS");
  });

  it("sends nothing when an unpaid cash order is confirmed", () => {
    expect(orderSms("CONFIRMED", order, shop)).toBeNull();
  });
});

describe("notifyOrder", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    findFirstOrThrow.mockResolvedValue({
      ...order,
      customer: { phone: "+233240146205" },
    });
  });

  it("texts the customer of the order", async () => {
    await notifyOrder({ orderNumber: order.orderNumber }, "RECEIVED");
    expect(sendSms).toHaveBeenCalledExactlyOnceWith(
      "+233240146205",
      orderSms("RECEIVED", order, shop),
    );
  });

  it.each([
    ["the SMS provider", sendSms],
    ["the database", findFirstOrThrow],
  ])("logs and carries on when %s fails", async (_, broken) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    broken.mockRejectedValue(new Error("down"));
    await expect(
      notifyOrder({ orderNumber: order.orderNumber }, "CANCELLED"),
    ).resolves.toBeUndefined();
    expect(log).toHaveBeenCalledOnce();
  });
});
