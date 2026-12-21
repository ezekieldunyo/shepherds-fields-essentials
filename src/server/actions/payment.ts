"use server";

import { z } from "zod";
import { getOrderAccess } from "@/lib/order-access";
import {
  getPaymentProgress,
  startPayment,
  type PaymentProgress,
} from "@/lib/payments";

const orderNumberSchema = z
  .string()
  .max(20)
  .regex(/^SFE-[0-9A-Z]+$/);

/** For the "Confirming your payment…" page. Null when there's nothing to show. */
export async function checkPayment(
  orderNumber: string,
): Promise<PaymentProgress | null> {
  const number = orderNumberSchema.parse(orderNumber);
  const phone = await getOrderAccess(number);
  return phone ? getPaymentProgress(number, phone) : null;
}

export type PayResult =
  { ok: true; url: string } | { ok: false; message: string };

const messages = {
  "not-found": "We can't find this order. Please message us on WhatsApp.",
  closed: "This order can't be paid for any more. Please message us.",
  "sold-out":
    "Sorry, some of these items have just sold out. Please message us before you pay.",
  paid: "We already have your payment. You don't need to pay again.",
  "in-progress":
    "Your last payment is still going through. Check your phone for the approval message, then wait a minute.",
} as const;

/** "Pay now" or "Try again" for an order that isn't paid yet. */
export async function payForOrder(orderNumber: string): Promise<PayResult> {
  const number = orderNumberSchema.parse(orderNumber);
  const phone = await getOrderAccess(number);
  if (!phone) return { ok: false, message: messages["not-found"] };
  try {
    const result = await startPayment(number, phone);
    return result.ok ? result : { ok: false, message: messages[result.reason] };
  } catch (error) {
    console.error(`Could not start a payment for ${number}`, error);
    return {
      ok: false,
      message: "We couldn't open the payment page. Please try again.",
    };
  }
}
