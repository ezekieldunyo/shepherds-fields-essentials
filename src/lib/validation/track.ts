/** The order tracking form (C-12). */
import { z } from "zod";
import { phoneSchema } from "./phone";

/** "sfe 24a7k9", "SFE24A7K9" or just "24A7K9" → "SFE-24A7K9". */
export function normalizeOrderNumber(input: string): string | null {
  const code = input.toUpperCase().replace(/[^0-9A-Z]/g, "");
  const match = /^(?:SFE)?([0-9A-Z]{6})$/.exec(code);
  return match && `SFE-${match[1]}`;
}

export const trackSchema = z.object({
  orderNumber: z
    .string()
    .max(40, "Enter your order number, like SFE-24A7K9.")
    .transform((value, ctx) => {
      const orderNumber = normalizeOrderNumber(value);
      if (orderNumber) return orderNumber;
      ctx.addIssue("Enter your order number, like SFE-24A7K9.");
      return z.NEVER;
    }),
  phone: phoneSchema,
});
