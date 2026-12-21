/**
 * Who may see an order page. The order number alone isn't enough: the phone
 * number must match too. After checkout, or after the tracking form, a signed
 * cookie opens that one order. Without the signature, anyone could make their
 * own cookie and guess order numbers without the tracking form's limits.
 * Server-only.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "sfe_order";

function sign(orderNumber: string, phone: string): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not set");
  return createHmac("sha256", secret)
    .update(`order-access:${orderNumber}:${phone}`)
    .digest("base64url");
}

/** The cookie's value: the phone number (E.164) and a signature. */
export function accessToken(orderNumber: string, phone: string): string {
  return `${phone}.${sign(orderNumber, phone)}`;
}

/** The phone number, or null when the token wasn't made here for this order. */
export function phoneFromToken(
  orderNumber: string,
  token: string,
): string | null {
  const [phone, signature = ""] = token.split(".");
  const given = Buffer.from(signature);
  const expected = Buffer.from(sign(orderNumber, phone));
  return given.length === expected.length && timingSafeEqual(given, expected)
    ? phone
    : null;
}

/**
 * Lets this browser open the order. Only call it when the phone number is the
 * order's own, and from a server action: pages can't set cookies.
 */
export async function allowOrderAccess(orderNumber: string, phone: string) {
  (await cookies()).set(COOKIE, accessToken(orderNumber, phone), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    // One cookie per order, sent only to that order's pages.
    path: `/order/${orderNumber}`,
    maxAge: 60 * 60 * 24 * 30,
  });
}

/** The order's phone number, or null when this browser may not see it. */
export async function getOrderAccess(
  orderNumber: string,
): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? phoneFromToken(orderNumber, token) : null;
}
