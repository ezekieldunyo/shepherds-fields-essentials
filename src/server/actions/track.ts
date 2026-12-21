"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { allowOrderAccess } from "@/lib/order-access";
import { orderBelongsTo } from "@/lib/orders";
import { allowAttempt, clearAttempts, clientIp } from "@/lib/rate-limit";
import { errorsByPath } from "@/lib/validation/errors";
import { trackSchema } from "@/lib/validation/track";

const MINUTES = 15;
/** Many phones on one mobile network can share an address, so not too low. */
const TRIES_PER_IP = 20;
/** Higher, so a stranger can't easily lock a customer out of their order. */
const TRIES_PER_ORDER = 60;

export type TrackResult = {
  message?: string;
  errors?: Record<string, string>;
};

/**
 * Opens the order's page when the order number and phone number belong
 * together. A wrong number of either kind gets the same answer, so nobody can
 * find out which orders exist or who made them (NF-05).
 */
export async function trackOrder(
  _previous: TrackResult | null,
  form: FormData,
): Promise<TrackResult> {
  const parsed = trackSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: errorsByPath(parsed.error) };
  const { orderNumber, phone } = parsed.data;

  // Every try counts, right or wrong, so an own order can't reset the count.
  const ip = clientIp(await headers());
  if (
    !(await allowAttempt(`track:ip:${ip}`, TRIES_PER_IP, MINUTES)) ||
    !(await allowAttempt(
      `track:order:${orderNumber}`,
      TRIES_PER_ORDER,
      MINUTES,
    ))
  ) {
    return {
      message: `Too many tries. Please wait ${MINUTES} minutes, then try again.`,
    };
  }

  if (!(await orderBelongsTo(orderNumber, phone))) {
    return {
      message:
        "We can't find an order with that order number and phone number. Check both and try again.",
    };
  }
  await allowOrderAccess(orderNumber, phone);
  after(() => clearAttempts()); // Only the ones past their time.
  redirect(`/order/${orderNumber}`);
}
