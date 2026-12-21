import { describe, expect, it } from "vitest";
import {
  canCancel,
  canRecordCash,
  hasTakenStock,
  isWaitingForPayment,
  needsRefund,
  nextStatus,
  type OrderState,
} from "@/lib/order-rules";

const cash: OrderState = {
  status: "PENDING",
  paymentStatus: "UNPAID",
  paymentMethod: "CASH_ON_DELIVERY",
  fulfillment: "DELIVERY",
};
const online: OrderState = { ...cash, paymentMethod: "PAYSTACK" };

describe("nextStatus", () => {
  it("takes a delivery from pending to completed", () => {
    expect(nextStatus(cash)).toBe("CONFIRMED");
    expect(nextStatus({ ...cash, status: "CONFIRMED" })).toBe(
      "OUT_FOR_DELIVERY",
    );
    expect(
      nextStatus({
        ...cash,
        status: "OUT_FOR_DELIVERY",
        paymentStatus: "PAID",
      }),
    ).toBe("COMPLETED");
  });

  it("uses ready for pickup when the customer collects", () => {
    expect(
      nextStatus({ ...cash, status: "CONFIRMED", fulfillment: "PICKUP" }),
    ).toBe("READY_FOR_PICKUP");
  });

  it("doesn't complete an order before it's paid", () => {
    expect(nextStatus({ ...cash, status: "OUT_FOR_DELIVERY" })).toBeNull();
    expect(nextStatus({ ...cash, status: "READY_FOR_PICKUP" })).toBeNull();
  });

  it("never lets the owner confirm an unpaid online order", () => {
    expect(isWaitingForPayment(online)).toBe(true);
    expect(nextStatus(online)).toBeNull();
  });

  it("can confirm a paid order that was short of stock", () => {
    expect(nextStatus({ ...online, paymentStatus: "PAID" })).toBe("CONFIRMED");
  });

  it.each(["COMPLETED", "CANCELLED"] as const)("stops at %s", (status) => {
    const order: OrderState = { ...cash, status, paymentStatus: "PAID" };
    expect(nextStatus(order)).toBeNull();
    expect(canCancel(order)).toBe(false);
  });
});

describe("canRecordCash", () => {
  it("is only for unpaid cash orders that are still going", () => {
    expect(canRecordCash(cash)).toBe(true);
    expect(canRecordCash({ ...cash, paymentStatus: "PAID" })).toBe(false);
    expect(canRecordCash({ ...cash, status: "CANCELLED" })).toBe(false);
    expect(canRecordCash(online)).toBe(false);
  });
});

it("knows when a customer is owed money", () => {
  const cancelled: OrderState = { ...cash, status: "CANCELLED" };
  expect(needsRefund(cancelled)).toBe(false);
  expect(needsRefund({ ...cancelled, paymentStatus: "PAID" })).toBe(true);
  expect(needsRefund({ ...cancelled, paymentStatus: "REFUNDED" })).toBe(false);
});

it("only returns stock for orders that took it", () => {
  expect(hasTakenStock("PENDING")).toBe(false);
  expect(hasTakenStock("CONFIRMED")).toBe(true);
  expect(hasTakenStock("OUT_FOR_DELIVERY")).toBe(true);
});
