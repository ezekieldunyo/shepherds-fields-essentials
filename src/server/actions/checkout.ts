"use server";

import { db } from "@/lib/db";
import { rememberCustomerPhone } from "@/lib/order-access";
import { createOrder } from "@/lib/orders";
import { loadQuote, type Quote, type QuoteInput } from "@/lib/pricing";
import {
  fieldErrors,
  orderSchema,
  quoteSchema,
  type FieldErrors,
  type OrderFormInput,
} from "@/lib/validation/checkout";

/** Current prices, stock and totals for a cart. Saves nothing. */
export async function getQuote(input: QuoteInput): Promise<Quote> {
  const { quote } = await loadQuote(db, quoteSchema.parse(input));
  return quote;
}

export type PlaceOrderResult =
  | { ok: true; orderNumber: string }
  | { ok: false; message: string; errors: FieldErrors; cartChanged?: boolean };

export async function placeOrder(
  input: OrderFormInput,
): Promise<PlaceOrderResult> {
  const parsed = orderSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please check the details marked below.",
      errors: fieldErrors(parsed.error),
    };
  }

  const result = await createOrder(parsed.data);
  if (result.ok) {
    await rememberCustomerPhone(parsed.data.phone);
    return result;
  }

  switch (result.reason) {
    case "cart":
      return {
        ok: false,
        message:
          "Some items in your cart just sold out or changed. Please go back to your cart and check them.",
        errors: {},
        cartChanged: true,
      };
    case "zone":
      return {
        ok: false,
        message: "We don't deliver to that area right now.",
        errors: { zoneId: "Choose another area." },
      };
    case "promo":
      return {
        ok: false,
        message: "Your promo code can't be used. Fix it or remove it.",
        errors: { promoCode: result.quote.promoError ?? undefined },
      };
  }
}
