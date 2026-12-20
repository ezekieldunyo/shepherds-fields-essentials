/**
 * Who may see an order page. The order number alone isn't enough: the phone
 * number must match too. After checkout the phone number is kept in a cookie
 * that page scripts can't read. Phase 8's tracking form will set the same one.
 */
import { cookies } from "next/headers";
import { normalizeGhanaPhone } from "./phone";

const COOKIE = "sfe_phone";

/** Call from a server action only: pages can't set cookies. */
export async function rememberCustomerPhone(phone: string) {
  (await cookies()).set(COOKIE, phone, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/order",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function getCustomerPhone(): Promise<string | null> {
  const value = (await cookies()).get(COOKIE)?.value;
  return value ? normalizeGhanaPhone(value) : null;
}
