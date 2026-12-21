import { z } from "zod";
import { normalizeGhanaPhone } from "@/lib/phone";

/** A Ghana number as people type it → E.164. */
export const phoneSchema = z.string().transform((value, ctx) => {
  const phone = normalizeGhanaPhone(value);
  if (phone) return phone;
  ctx.addIssue("Enter a Ghana phone number, like 024 123 4567.");
  return z.NEVER;
});
