/**
 * Paying for an order with Paystack. Server-only.
 *
 * Every try at paying is a `Payment` row with its own reference, saved as
 * UNPAID before the customer goes to Paystack. Only `confirmPayment`, called
 * by the webhook, turns a payment and its order into PAID.
 */
import { randomBytes } from "node:crypto";
import type { OrderStatus, PaymentStatus } from "@/generated/prisma/client";
import { db } from "./db";
import { formatGHS } from "./money";
import {
  initializeTransaction,
  verifyTransaction,
  type PaystackTransaction,
} from "./paystack";
import { countPromoUse } from "./promos";
import { absoluteUrl } from "./site";
import { takeStock } from "./stock";

/**
 * - `paid`: confirmed by the webhook.
 * - `received`: Paystack has the money; the webhook is still on its way.
 * - `waiting`: the customer is still approving the payment.
 * - `unpaid`: the last try failed or was left, or there hasn't been one.
 */
export type PaymentProgress = "paid" | "received" | "waiting" | "unpaid";

/** What a Paystack status means for an order the webhook hasn't confirmed. */
export function progressFromPaystack(status: string): PaymentProgress {
  if (status === "success") return "received";
  // Anything else unknown counts as waiting, so nobody is asked to pay twice.
  return ["failed", "abandoned", "reversed"].includes(status)
    ? "unpaid"
    : "waiting";
}

const isSettled = (status: PaymentStatus) =>
  status === "PAID" || status === "REFUNDED";

/** Asks Paystack about earlier tries; the most advanced one wins. */
async function checkAttempts(references: string[]): Promise<PaymentProgress> {
  const all = await Promise.all(
    references.map(async (reference) =>
      progressFromPaystack((await verifyTransaction(reference)).status),
    ),
  );
  if (all.includes("received")) return "received";
  return all.includes("waiting") ? "waiting" : "unpaid";
}

const payableOrder = {
  id: true,
  orderNumber: true,
  status: true,
  paymentStatus: true,
  paymentMethod: true,
  total: true,
  payments: {
    where: { method: "PAYSTACK", status: "UNPAID" },
    orderBy: { createdAt: "desc" },
    take: 5,
    select: { reference: true },
  },
} as const;

/** How the payment is going. Null when the order isn't this customer's. */
export async function getPaymentProgress(
  orderNumber: string,
  phone: string,
): Promise<PaymentProgress | null> {
  const order = await db.order.findFirst({
    where: { orderNumber, customer: { phone } },
    select: payableOrder,
  });
  if (!order) return null;
  if (isSettled(order.paymentStatus)) return "paid";
  return checkAttempts(order.payments.map((p) => p.reference));
}

export type StartPaymentResult =
  | { ok: true; url: string }
  | {
      ok: false;
      reason: "not-found" | "closed" | "sold-out" | "paid" | "in-progress";
    };

/** Starts a payment, or a new try, for an unpaid Paystack order. */
export async function startPayment(
  orderNumber: string,
  phone: string,
): Promise<StartPaymentResult> {
  const order = await db.order.findFirst({
    where: { orderNumber, customer: { phone }, paymentMethod: "PAYSTACK" },
    select: {
      ...payableOrder,
      items: {
        select: { quantity: true, variant: { select: { stock: true } } },
      },
    },
  });
  if (!order) return { ok: false, reason: "not-found" };
  if (isSettled(order.paymentStatus)) return { ok: false, reason: "paid" };
  if (order.status !== "PENDING") return { ok: false, reason: "closed" };

  // Paystack may already have the money from an earlier try.
  const progress = await checkAttempts(order.payments.map((p) => p.reference));
  if (progress === "received") return { ok: false, reason: "paid" };
  if (progress === "waiting") return { ok: false, reason: "in-progress" };

  if (order.items.some((item) => item.variant.stock < item.quantity)) {
    return { ok: false, reason: "sold-out" };
  }

  const reference = `${order.orderNumber}-${randomBytes(5).toString("hex")}`;
  await db.payment.create({
    data: {
      orderId: order.id,
      method: "PAYSTACK",
      reference,
      amount: order.total,
      status: "UNPAID",
    },
  });
  try {
    const url = await initializeTransaction({
      amount: order.total,
      reference,
      // Paystack needs an email, but we don't ask customers for one. This
      // reserved address receives nothing, so no receipt goes to a stranger.
      email: `${order.orderNumber.toLowerCase()}@example.com`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      returnUrl: absoluteUrl(`/order/${order.orderNumber}/confirm`),
    });
    return { ok: true, url };
  } catch (error) {
    // Paystack may not know this reference, so don't ask about it again.
    await db.payment.update({
      where: { reference },
      data: { status: "FAILED" },
    });
    throw error;
  }
}

/** The owner's note when money arrived for an order that can't just go ahead. */
export function paymentProblem(
  order: { status: OrderStatus; paymentStatus: PaymentStatus; total: number },
  paid: { amount: number; currency: string; reference: string },
): string | null {
  if (paid.currency !== "GHS" || paid.amount !== order.total) {
    return `Paystack payment ${paid.reference} was ${paid.currency} ${(paid.amount / 100).toFixed(2)}, but the order total is ${formatGHS(order.total)}. Not marked as paid.`;
  }
  if (isSettled(order.paymentStatus)) {
    return `Paid more than once. Refund Paystack payment ${paid.reference} (${formatGHS(paid.amount)}).`;
  }
  if (order.status === "CANCELLED") {
    return `Paid after the order was cancelled. Refund Paystack payment ${paid.reference} (${formatGHS(paid.amount)}).`;
  }
  return null;
}

/** Adds a note once, keeping earlier ones. */
export function addNote(existing: string | null, note: string): string {
  if (!existing) return note;
  return existing.includes(note) ? existing : `${existing}\n${note}`;
}

export type ConfirmResult =
  | "confirmed"
  /** This payment was handled before; nothing changed. */
  | "already"
  /** Paid, but stock ran out. The owner has to look at the order. */
  | "out-of-stock"
  /** Recorded, but something is wrong and the owner has to look. */
  | "flagged"
  /** Not a payment this shop started. */
  | "unknown"
  /** Paystack's verify call doesn't say it succeeded. */
  | "not-successful";

/**
 * Handles a successful payment exactly once, however often it's called. Call
 * it only after checking the webhook signature: it asks Paystack to verify the
 * payment and doesn't trust anything else from the webhook.
 */
export async function confirmPayment(
  reference: string,
): Promise<ConfirmResult> {
  const attempt = await db.payment.findUnique({
    where: { reference },
    select: { orderId: true, status: true },
  });
  if (!attempt) return "unknown";
  if (isSettled(attempt.status)) return "already";

  const paid = await verifyTransaction(reference);
  if (paid.status !== "success" || paid.reference !== reference) {
    return "not-successful";
  }
  return recordPayment(attempt.orderId, paid);
}

async function recordPayment(
  orderId: string,
  paid: PaystackTransaction,
): Promise<ConfirmResult> {
  const { reference } = paid;
  return db.$transaction(
    async (tx) => {
      // One payment at a time per order: a repeated webhook waits here, then
      // sees that the payment is already recorded.
      await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id" = ${orderId} FOR UPDATE`;
      const payment = await tx.payment.findUniqueOrThrow({
        where: { reference },
        select: {
          status: true,
          order: {
            select: {
              status: true,
              paymentStatus: true,
              total: true,
              attentionNote: true,
              promoCodeId: true,
              items: {
                select: {
                  variantId: true,
                  quantity: true,
                  productName: true,
                  variantLabel: true,
                },
              },
            },
          },
        },
      });
      if (isSettled(payment.status)) return "already";
      const { order } = payment;

      const problem = paymentProblem(order, paid);
      const isRightAmount =
        paid.currency === "GHS" && paid.amount === order.total;
      await tx.payment.update({
        where: { reference },
        data: {
          ...(isRightAmount && { status: "PAID" }),
          channel: paid.channel,
          raw: paid,
        },
      });

      if (problem) {
        await tx.order.update({
          where: { id: orderId },
          data: {
            attentionNote: addNote(order.attentionNote, problem),
            // A refunded order stays refunded; the note covers the new money.
            ...(isRightAmount &&
              !isSettled(order.paymentStatus) && { paymentStatus: "PAID" }),
          },
        });
        return "flagged";
      }

      // Already past PENDING means its stock was taken before.
      const short =
        order.status === "PENDING"
          ? await takeStock(tx, orderId, order.items)
          : [];
      if (short.length > 0) {
        // Stays PENDING, which always means "stock not taken yet".
        const names = short
          .map((i) => `${i.quantity} × ${i.productName} (${i.variantLabel})`)
          .join(", ");
        await tx.order.update({
          where: { id: orderId },
          data: {
            paymentStatus: "PAID",
            attentionNote: addNote(
              order.attentionNote,
              `Paid, but not enough stock for: ${names}. Restock and confirm the order, or refund the customer.`,
            ),
          },
        });
        return "out-of-stock";
      }
      if (order.status === "PENDING") {
        await countPromoUse(tx, order.promoCodeId, 1);
      }
      await tx.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: "PAID",
          ...(order.status === "PENDING" && { status: "CONFIRMED" }),
        },
      });
      return "confirmed";
    },
    { maxWait: 10_000, timeout: 15_000 },
  );
}
