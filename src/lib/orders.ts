/** Creating and reading orders. Server-only. */
import { randomInt } from "node:crypto";
import type { OrderStatus, Prisma } from "@/generated/prisma/client";
import { db } from "./db";
import { isUniqueClash } from "./db-errors";
import { loadQuote, type Quote } from "./pricing";
import type { OrderInput } from "./validation/checkout";

// No 0/O, 1/I/L or U/V: easy to read out over the phone.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTWXYZ";

/** A short random number, e.g. "SFE-24A7K9". */
export function newOrderNumber(): string {
  const code = Array.from(
    { length: 6 },
    () => ALPHABET[randomInt(ALPHABET.length)],
  );
  return `SFE-${code.join("")}`;
}

export type CreateOrderResult =
  /** `isNew` is false when this checkout had already made the order. */
  | { ok: true; orderNumber: string; isNew: boolean }
  /** Something changed since the customer last saw the total. */
  | { ok: false; reason: "cart" | "zone" | "promo"; quote: Quote };

/**
 * Saves a new order (PENDING, UNPAID). Prices, stock, promo and delivery fee
 * are read again here, so nothing the browser says about money matters.
 *
 * `checkoutId` becomes the order's id, so a double tap or a retry on a bad
 * connection returns the first order instead of making a second.
 *
 * Stock isn't taken yet: that happens when the payment is confirmed, or when
 * the owner confirms a cash order.
 */
export async function createOrder(
  input: OrderInput,
): Promise<CreateOrderResult> {
  const ATTEMPTS = 3;
  for (let attempt = 1; ; attempt++) {
    try {
      return await tryCreateOrder(input);
    } catch (error) {
      // Two requests raced (same checkout or same new customer), or the
      // random order number is taken. Trying again settles all three.
      if (!isUniqueClash(error) || attempt === ATTEMPTS) throw error;
    }
  }
}

async function tryCreateOrder(input: OrderInput): Promise<CreateOrderResult> {
  // Read before the transaction to keep it short on a slow connection.
  const [existing, { quote, promoCodeId }] = await Promise.all([
    db.order.findFirst({
      where: { id: input.checkoutId, customer: { phone: input.phone } },
      select: { orderNumber: true },
    }),
    loadQuote(db, input),
  ]);
  if (existing) return { ok: true, ...existing, isNew: false };

  if (!quote.canCheckout) return { ok: false, reason: "cart", quote };
  const { deliveryFee } = quote;
  if (deliveryFee === null) return { ok: false, reason: "zone", quote };
  if (quote.promoError) return { ok: false, reason: "promo", quote };

  const isDelivery = input.fulfillment === "DELIVERY";
  const save = async (tx: Prisma.TransactionClient) => {
    const customer = await tx.customer.upsert({
      where: { phone: input.phone },
      create: {
        phone: input.phone,
        name: input.name,
        marketingOptIn: input.marketingOptIn,
      },
      update: {
        name: input.name,
        // Leaving the box empty on a later order doesn't cancel an earlier yes.
        ...(input.marketingOptIn && { marketingOptIn: true }),
      },
      select: { id: true },
    });

    return tx.order.create({
      data: {
        id: input.checkoutId,
        orderNumber: newOrderNumber(),
        customerId: customer.id,
        paymentMethod: input.paymentMethod,
        fulfillment: input.fulfillment,
        deliveryZoneId: isDelivery ? input.zoneId : null,
        address: isDelivery ? input.address : null,
        notes: input.notes,
        promoCodeId,
        subtotal: quote.subtotal,
        discount: quote.discount,
        deliveryFee,
        total: quote.total,
        items: {
          create: quote.lines.map((line) => ({
            variantId: line.variantId,
            productName: line.product!.name,
            variantLabel: line.product!.label,
            unitPrice: line.unitPrice,
            quantity: line.quantity,
          })),
        },
      },
      select: { orderNumber: true },
    });
  };

  // The customer and the order with its items are saved together or not at all.
  const order = await db.$transaction(save, {
    maxWait: 10_000,
    timeout: 15_000,
  });
  return { ok: true, ...order, isNew: true };
}

/** Whether this phone number (E.164) placed the order. */
export async function orderBelongsTo(
  orderNumber: string,
  phone: string,
): Promise<boolean> {
  const order = await db.order.findFirst({
    where: { orderNumber, customer: { phone } },
    select: { id: true },
  });
  return order !== null;
}

/** An order, only when the phone number (E.164) is the one it was made with. */
export async function getOrderForPhone(orderNumber: string, phone: string) {
  return db.order.findFirst({
    where: { orderNumber, customer: { phone } },
    select: {
      orderNumber: true,
      status: true,
      paymentStatus: true,
      paymentMethod: true,
      fulfillment: true,
      address: true,
      notes: true,
      subtotal: true,
      discount: true,
      deliveryFee: true,
      total: true,
      createdAt: true,
      deliveryZone: { select: { name: true } },
      promoCode: { select: { code: true } },
      items: {
        select: {
          id: true,
          productName: true,
          variantLabel: true,
          unitPrice: true,
          quantity: true,
        },
      },
    },
  });
}

/** Status in the customer's words (C-12). */
export function orderStatusLabel(
  status: OrderStatus,
  fulfillment: "PICKUP" | "DELIVERY",
): string {
  switch (status) {
    case "PENDING":
      return "Pending";
    case "CONFIRMED":
      return "Confirmed";
    case "READY_FOR_PICKUP":
      return "Ready for pickup";
    case "OUT_FOR_DELIVERY":
      return "Out for delivery";
    case "COMPLETED":
      return fulfillment === "PICKUP" ? "Picked up" : "Delivered";
    case "CANCELLED":
      return "Cancelled";
  }
}

export type TimelineOrder = {
  status: OrderStatus;
  fulfillment: "PICKUP" | "DELIVERY";
};

export type TimelineStep = {
  label: string;
  state: "done" | "current" | "next";
};

/** The steps an order goes through, and how far it has got. */
export function orderTimeline(order: TimelineOrder): TimelineStep[] {
  const placed = "Order placed";
  // We don't keep how far it got before it was cancelled.
  if (order.status === "CANCELLED") {
    return [
      { label: placed, state: "done" },
      { label: "Cancelled", state: "current" },
    ];
  }
  const statuses: OrderStatus[] = [
    "PENDING",
    "CONFIRMED",
    order.fulfillment === "PICKUP" ? "READY_FOR_PICKUP" : "OUT_FOR_DELIVERY",
    "COMPLETED",
  ];
  const now = statuses.indexOf(order.status);
  return statuses.map((status, i) => ({
    label:
      status === "PENDING"
        ? placed
        : orderStatusLabel(status, order.fulfillment),
    state:
      i < now || order.status === "COMPLETED"
        ? "done"
        : i === now
          ? "current"
          : "next",
  }));
}
