/** Text messages to customers about their orders (C-11, A-06). Server-only. */
import type {
  Fulfillment,
  OrderStatus,
  PaymentStatus,
  Prisma,
} from "@/generated/prisma/client";
import { db } from "./db";
import { formatGHS } from "./money";
import { formatGhanaPhone } from "./phone";
import { readShopSettings, type ShopSettings } from "./shop-settings";
import { absoluteUrl, site } from "./site";
import { sendSms } from "./sms";

export type OrderEvent =
  /** A pay on delivery/pickup order was placed. */
  | "RECEIVED"
  /** Paid, but stock ran out, so the owner has to sort it out first. */
  | "PAID_ON_HOLD"
  /** The order moved to this status. */
  | Exclude<OrderStatus, "PENDING">;

export type SmsOrder = {
  orderNumber: string;
  paymentStatus: PaymentStatus;
  fulfillment: Fulfillment;
  /** Pesewas. */
  total: number;
};

/** The owner's settings that some texts mention. */
export type SmsShop = Pick<ShopSettings, "whatsapp" | "pickupAddress">;

/**
 * The text for an event, or null when it doesn't need one.
 *
 * Keep each text within 160 plain characters, which is one SMS
 * (a long pickup address can make it two). "₵" or a curly
 * quote would cut that to 70, so amounts say "GHS". Nothing the customer typed
 * goes in: anyone can enter someone else's number at checkout.
 */
export function orderSms(
  event: OrderEvent,
  order: SmsOrder,
  shop: SmsShop,
): string | null {
  const body = smsBody(event, order, shop);
  if (!body) return null;
  const link = absoluteUrl(`/order/${order.orderNumber}`);
  return `${site.shortName}: ${body} Track: ${link}`;
}

function smsBody(
  event: OrderEvent,
  order: SmsOrder,
  shop: SmsShop,
): string | null {
  const number = order.orderNumber;
  const total = formatGHS(order.total).replace("₵", "GHS ");
  const isPaid = order.paymentStatus === "PAID";
  const bring = isPaid ? "" : ` Please have ${total} ready.`;

  switch (event) {
    case "RECEIVED":
      return `We got your order ${number}. Pay ${total} ${order.fulfillment === "PICKUP" ? "at pickup" : "on delivery"}. We'll call to confirm.`;
    case "PAID_ON_HOLD":
      return `We got your payment of ${total} for order ${number}. We'll call you about it soon.`;
    case "CONFIRMED":
      // The owner confirms cash orders by talking to the customer.
      return isPaid
        ? `We got your payment of ${total}. Order ${number} is confirmed. Thank you!`
        : null;
    case "OUT_FOR_DELIVERY":
      return `Order ${number} is on its way.${bring}`;
    case "READY_FOR_PICKUP":
      return `Order ${number} is ready at ${shop.pickupAddress}.${bring}`;
    case "COMPLETED":
      return `Order ${number} is complete. Thank you for shopping with us!`;
    case "CANCELLED":
      return `Order ${number} is cancelled. Questions? Call ${formatGhanaPhone(shop.whatsapp).replace(/\s/g, " ")}.`;
  }
}

/**
 * Texts the customer about their order. Never throws: a failed SMS is logged
 * and the order carries on. Call it after the database transaction, inside
 * `after()` so nobody waits for the SMS provider.
 */
export async function notifyOrder(
  where: Prisma.OrderWhereInput,
  event: OrderEvent,
): Promise<void> {
  let orderNumber = "unknown order";
  try {
    const order = await db.order.findFirstOrThrow({
      where,
      select: {
        orderNumber: true,
        paymentStatus: true,
        fulfillment: true,
        total: true,
        customer: { select: { phone: true } },
      },
    });
    orderNumber = order.orderNumber;
    const message = orderSms(event, order, await readShopSettings());
    if (message) await sendSms(order.customer.phone, message);
  } catch (error) {
    console.error(`SMS not sent: ${event} for ${orderNumber}`, error);
  }
}
