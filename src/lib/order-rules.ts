/** What the owner may do with an order. No database, so it's easy to test. */
import type {
  Fulfillment,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from "@/generated/prisma/client";

/** The statuses an order can move forward to. */
export type NextStatus = Exclude<OrderStatus, "PENDING" | "CANCELLED">;

export type OrderState = {
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  fulfillment: Fulfillment;
};

/** Chose Paystack but hasn't paid. Only the webhook can move it on. */
export function isWaitingForPayment(order: OrderState): boolean {
  return (
    order.status === "PENDING" &&
    order.paymentMethod === "PAYSTACK" &&
    order.paymentStatus !== "PAID"
  );
}

/** The status that comes next, whether or not it's allowed yet. */
function statusAfter(order: OrderState): NextStatus | null {
  switch (order.status) {
    case "PENDING":
      return "CONFIRMED";
    case "CONFIRMED":
      return order.fulfillment === "PICKUP"
        ? "READY_FOR_PICKUP"
        : "OUT_FOR_DELIVERY";
    case "READY_FOR_PICKUP":
    case "OUT_FOR_DELIVERY":
      return "COMPLETED";
    case "COMPLETED":
    case "CANCELLED":
      return null;
  }
}

/**
 * The next status the owner can choose, or null. An order can't be completed
 * before the money is recorded, so sales figures stay right.
 */
export function nextStatus(order: OrderState): NextStatus | null {
  if (isWaitingForPayment(order)) return null;
  const next = statusAfter(order);
  if (next === "COMPLETED" && order.paymentStatus !== "PAID") return null;
  return next;
}

export function canCancel(order: OrderState): boolean {
  return order.status !== "COMPLETED" && order.status !== "CANCELLED";
}

export function canRecordCash(order: OrderState): boolean {
  return (
    order.paymentMethod === "CASH_ON_DELIVERY" &&
    order.paymentStatus === "UNPAID" &&
    canCancel(order)
  );
}

/** Cancelled, but the customer's money hasn't been given back. */
export function needsRefund(order: OrderState): boolean {
  return order.status === "CANCELLED" && order.paymentStatus === "PAID";
}

/** PENDING always means the items haven't been taken out of stock. */
export function hasTakenStock(status: OrderStatus): boolean {
  return status !== "PENDING" && status !== "CANCELLED";
}
