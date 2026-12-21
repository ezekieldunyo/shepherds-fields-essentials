import { z } from "zod";

const first = (value: unknown) => (Array.isArray(value) ? value[0] : value);

export const ORDER_STATUS_FILTERS = {
  all: "All orders",
  new: "To confirm",
  confirmed: "Confirmed",
  "on-the-way": "Ready / on the way",
  completed: "Completed",
  cancelled: "Cancelled",
  unpaid: "Waiting for payment",
  attention: "Needs attention",
} as const;

export const ORDER_DATE_FILTERS = {
  any: "Any day",
  today: "Today",
  yesterday: "Yesterday",
  week: "Last 7 days",
  month: "Last 30 days",
} as const;

const keys = <T extends object>(options: T) =>
  Object.keys(options) as [keyof T & string, ...(keyof T & string)[]];

/** Filters from the address bar. Anything unknown falls back to the default. */
export const orderFiltersSchema = z.object({
  status: z.preprocess(first, z.enum(keys(ORDER_STATUS_FILTERS)).catch("all")),
  date: z.preprocess(first, z.enum(keys(ORDER_DATE_FILTERS)).catch("any")),
  page: z.preprocess(first, z.coerce.number().int().min(1).max(5000).catch(1)),
});

export type OrderFilters = z.output<typeof orderFiltersSchema>;

const id = z.string().min(1).max(64);
const note = z
  .string()
  .trim()
  .max(500, "Use 500 letters or fewer.")
  .transform((value) => value || undefined);

export const moveOrderSchema = z.object({
  id,
  to: z.enum([
    "CONFIRMED",
    "READY_FOR_PICKUP",
    "OUT_FOR_DELIVERY",
    "COMPLETED",
  ]),
});
export const orderIdSchema = z.object({ id });
export const cancelOrderSchema = z.object({
  id,
  note,
  isRefunded: z.boolean(),
});
export const refundSchema = z.object({ id, note });
export const clearAttentionSchema = z.object({
  id,
  seen: z.string().min(1).max(10_000),
});
