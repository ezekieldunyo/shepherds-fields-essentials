/**
 * The owner's side of orders (A-05 to A-08). Server-only.
 *
 * Every change locks the order first, then checks it again, so two taps, two
 * phones or a payment arriving at the same moment can't do something twice.
 */
import type { OrderStatus, Prisma } from "@/generated/prisma/client";
import { ghanaDayStart } from "./dates";
import { db } from "./db";
import { formatGHS } from "./money";
import {
  canCancel,
  canRecordCash,
  hasTakenStock,
  needsRefund,
  nextStatus,
} from "./order-rules";
import { addNote } from "./payments";
import { countPromoUse } from "./promos";
import { returnStock, takeStock } from "./stock";
import type { OrderFilters } from "./validation/admin-orders";

export const ORDERS_PER_PAGE = 20;

/** New orders the owner has to act on, leaving out ones not paid online yet. */
export const toConfirm = {
  status: "PENDING",
  OR: [{ paymentMethod: "CASH_ON_DELIVERY" }, { paymentStatus: "PAID" }],
} satisfies Prisma.OrderWhereInput;

/**
 * Orders that count in reports and customer totals: not cancelled, and not
 * left unpaid on the Paystack page.
 */
export const countedOrder = {
  status: { not: "CANCELLED" },
  OR: [{ paymentMethod: "CASH_ON_DELIVERY" }, { paymentStatus: "PAID" }],
} satisfies Prisma.OrderWhereInput;

function statusFilter(status: OrderFilters["status"]): Prisma.OrderWhereInput {
  switch (status) {
    case "all":
      return {};
    case "attention":
      return { attentionNote: { not: null } };
    case "new":
      return toConfirm;
    case "unpaid":
      return {
        status: "PENDING",
        paymentMethod: "PAYSTACK",
        paymentStatus: { not: "PAID" },
      };
    case "confirmed":
      return { status: "CONFIRMED" };
    case "on-the-way":
      return { status: { in: ["READY_FOR_PICKUP", "OUT_FOR_DELIVERY"] } };
    case "completed":
      return { status: "COMPLETED" };
    case "cancelled":
      return { status: "CANCELLED" };
  }
}

function dateFilter(
  date: OrderFilters["date"],
  now: Date,
): Prisma.OrderWhereInput {
  switch (date) {
    case "any":
      return {};
    case "today":
      return { createdAt: { gte: ghanaDayStart(now) } };
    case "yesterday":
      return {
        createdAt: { gte: ghanaDayStart(now, 1), lt: ghanaDayStart(now) },
      };
    case "week":
      return { createdAt: { gte: ghanaDayStart(now, 6) } };
    case "month":
      return { createdAt: { gte: ghanaDayStart(now, 29) } };
  }
}

/** One page of orders, newest first. Pass a customer to see only theirs. */
export async function listOrders(
  { status, date, page }: OrderFilters,
  customerId?: string,
) {
  const rows = await db.order.findMany({
    where: {
      AND: [statusFilter(status), dateFilter(date, new Date()), { customerId }],
    },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      paymentStatus: true,
      paymentMethod: true,
      fulfillment: true,
      total: true,
      createdAt: true,
      attentionNote: true,
      customer: { select: { name: true } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * ORDERS_PER_PAGE,
    take: ORDERS_PER_PAGE + 1, // One extra tells us if there's another page.
  });
  return {
    orders: rows.slice(0, ORDERS_PER_PAGE),
    hasMore: rows.length > ORDERS_PER_PAGE,
  };
}

const paidPayments = {
  where: { status: "PAID" },
  select: { method: true, channel: true, reference: true, amount: true },
  orderBy: { createdAt: "asc" },
} satisfies Prisma.Order$paymentsArgs;

export async function getOrder(id: string) {
  return db.order.findUnique({
    where: { id },
    include: {
      customer: { select: { name: true, phone: true } },
      deliveryZone: { select: { name: true } },
      promoCode: { select: { code: true } },
      items: true,
      payments: paidPayments,
    },
  });
}

/** Why a change wasn't made, in words for the owner. Null when it was. */
type Problem = string | null;

const CHANGED =
  "This order has just changed. Check what it says now, then try again.";

const refundNote = (amount: number) =>
  `Refund the customer ${formatGHS(amount)}, then tap "I've refunded the customer".`;

const orderForUpdate = {
  id: true,
  orderNumber: true,
  status: true,
  paymentStatus: true,
  paymentMethod: true,
  fulfillment: true,
  total: true,
  cancelNote: true,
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
  payments: paidPayments,
} satisfies Prisma.OrderSelect;

type LockedOrder = Prisma.OrderGetPayload<{ select: typeof orderForUpdate }>;

function changeOrder(
  id: string,
  change: (
    tx: Prisma.TransactionClient,
    order: LockedOrder,
  ) => Promise<Problem>,
): Promise<Problem> {
  return db.$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id" = ${id} FOR UPDATE`;
      const order = await tx.order.findUnique({
        where: { id },
        select: orderForUpdate,
      });
      return order ? change(tx, order) : "We can't find this order.";
    },
    { maxWait: 10_000, timeout: 15_000 },
  );
}

/** Moves an order to its next status. Confirming takes its items from stock. */
export function moveOrder(id: string, to: OrderStatus): Promise<Problem> {
  return changeOrder(id, async (tx, order) => {
    if (nextStatus(order) !== to) return CHANGED;
    if (to === "CONFIRMED") {
      const short = await takeStock(tx, id, order.items);
      if (short.length > 0) {
        const names = short
          .map((i) => `${i.quantity} × ${i.productName} (${i.variantLabel})`)
          .join(", ");
        return `Not enough in stock for: ${names}. Add stock first, or cancel the order.`;
      }
      await countPromoUse(tx, order.promoCodeId, 1);
    }
    await tx.order.update({ where: { id }, data: { status: to } });
    return null;
  });
}

/** Records that a pay on delivery/pickup customer paid the full amount. */
export function recordCash(id: string): Promise<Problem> {
  return changeOrder(id, async (tx, order) => {
    if (!canRecordCash(order)) return CHANGED;
    await tx.payment.create({
      data: {
        orderId: id,
        method: "CASH_ON_DELIVERY",
        // Unique, so an order can never have two cash payments.
        reference: `CASH-${order.orderNumber}`,
        amount: order.total,
        status: "PAID",
        channel: "cash",
      },
    });
    await tx.order.update({ where: { id }, data: { paymentStatus: "PAID" } });
    return null;
  });
}

const refunded = (tx: Prisma.TransactionClient, orderId: string) =>
  tx.payment.updateMany({
    where: { orderId, status: "PAID" },
    data: { status: "REFUNDED" },
  });

/** Cancels an order and puts its items back in stock if they were taken. */
export function cancelOrder(
  id: string,
  { note, isRefunded }: { note?: string; isRefunded: boolean },
): Promise<Problem> {
  return changeOrder(id, async (tx, order) => {
    if (!canCancel(order)) return CHANGED;
    if (hasTakenStock(order.status)) {
      await returnStock(tx, id, order.items);
      await countPromoUse(tx, order.promoCodeId, -1);
    }

    const isPaid = order.paymentStatus === "PAID";
    const owed = order.payments.reduce((sum, p) => sum + p.amount, 0);
    if (isPaid && isRefunded) await refunded(tx, id);
    await tx.order.update({
      where: { id },
      data: {
        status: "CANCELLED",
        cancelNote: note,
        ...(isPaid && isRefunded && { paymentStatus: "REFUNDED" }),
        // Stays on the dashboard until the money is given back.
        ...(isPaid &&
          !isRefunded && {
            attentionNote: addNote(order.attentionNote, refundNote(owed)),
          }),
      },
    });
    return null;
  });
}

/** Records that a cancelled order's money was given back. */
export function recordRefund(id: string, note?: string): Promise<Problem> {
  return changeOrder(id, async (tx, order) => {
    if (!needsRefund(order)) return CHANGED;
    const owed = order.payments.reduce((sum, p) => sum + p.amount, 0);
    const otherNotes = (order.attentionNote ?? "")
      .split("\n")
      .filter((line) => line && line !== refundNote(owed))
      .join("\n");
    await refunded(tx, id);
    await tx.order.update({
      where: { id },
      data: {
        paymentStatus: "REFUNDED",
        attentionNote: otherNotes || null,
        ...(note && { cancelNote: addNote(order.cancelNote, note) }),
      },
    });
    return null;
  });
}

/**
 * Removes the "needs attention" note, but only the one the owner has read: a
 * new problem may have been added since.
 */
export async function clearAttention(
  id: string,
  seen: string,
): Promise<Problem> {
  const { count } = await db.order.updateMany({
    where: { id, attentionNote: seen },
    data: { attentionNote: null },
  });
  return count === 1 ? null : CHANGED;
}
