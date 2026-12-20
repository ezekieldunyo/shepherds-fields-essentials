import { z } from "zod";
import { MAX_LINES, MAX_QUANTITY } from "@/lib/cart";
import { normalizeGhanaPhone } from "@/lib/phone";

/** Empty or spaces-only text counts as "not given". */
const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((value) => value || undefined)
    .optional();

const id = z.string().min(1).max(64);

// Unknown keys, such as a price, are dropped by z.object.
const quoteFields = {
  lines: z
    .array(
      z.object({
        variantId: id,
        quantity: z.number().int().min(1).max(MAX_QUANTITY),
      }),
    )
    .max(MAX_LINES),
  fulfillment: z.enum(["PICKUP", "DELIVERY"], "Choose pickup or delivery."),
  zoneId: optionalText(64, "Choose your area."),
  promoCode: optionalText(40, "This promo code isn't valid."),
};

export const quoteSchema = z.object(quoteFields);

/**
 * Zod skips whole-form checks while any field is wrong. With this they always
 * run, so the customer sees every mistake at once.
 */
const isObject = ({ value }: { value: unknown }) =>
  typeof value === "object" && value !== null;

export const orderSchema = z
  .object({
    ...quoteFields,
    lines: quoteFields.lines.min(1, "Your cart is empty."),
    /** Made by the browser; sending the same one twice gives one order. */
    checkoutId: z.string().regex(/^[0-9a-f]{32}$/),
    name: z
      .string()
      .trim()
      .min(2, "Enter your name.")
      .max(80, "Use a shorter name."),
    phone: z.string().transform((value, ctx) => {
      const phone = normalizeGhanaPhone(value);
      if (phone) return phone;
      ctx.addIssue("Enter a Ghana phone number, like 024 123 4567.");
      return z.NEVER;
    }),
    address: optionalText(300, "Use 300 letters or fewer."),
    notes: optionalText(500, "Use 500 letters or fewer."),
    marketingOptIn: z.boolean(),
    paymentMethod: z.enum(
      ["PAYSTACK", "CASH_ON_DELIVERY"],
      "Choose how to pay.",
    ),
  })
  .refine((order) => order.fulfillment !== "DELIVERY" || order.zoneId, {
    path: ["zoneId"],
    message: "Choose your area.",
    when: isObject,
  })
  .refine((order) => order.fulfillment !== "DELIVERY" || order.address, {
    path: ["address"],
    message: "Enter your address or a landmark near you.",
    when: isObject,
  });

/** What the browser sends. */
export type OrderFormInput = z.input<typeof orderSchema>;
/** After validation: phone in E.164, text trimmed. */
export type OrderInput = z.output<typeof orderSchema>;

export type OrderField = keyof OrderFormInput;
export type FieldErrors = Partial<Record<OrderField, string>>;

/** The first message for each field. */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const name = issue.path[0] as OrderField;
    errors[name] ??= issue.message;
  }
  return errors;
}
