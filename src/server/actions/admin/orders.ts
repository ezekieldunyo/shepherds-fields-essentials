"use server";

import { refresh, updateTag } from "next/cache";
import { after } from "next/server";
import type { z } from "zod";
import {
  cancelOrder,
  clearAttention,
  moveOrder,
  recordCash,
  recordRefund,
} from "@/lib/admin-orders";
import { requireAdmin } from "@/lib/auth";
import { CATALOG_TAG } from "@/lib/catalog";
import { notifyOrder } from "@/lib/notifications";
import {
  cancelOrderSchema,
  clearAttentionSchema,
  moveOrderSchema,
  orderIdSchema,
  refundSchema,
} from "@/lib/validation/admin-orders";
import type { ActionResult } from "./result";

/** Shows the order as it is now, also when the change wasn't allowed. */
function finish(problem: string | null): ActionResult {
  refresh();
  return problem ? { ok: false, message: problem } : { ok: true };
}

export async function moveOrderTo(
  input: z.input<typeof moveOrderSchema>,
): Promise<ActionResult> {
  await requireAdmin();
  const { id, to } = moveOrderSchema.parse(input);
  const problem = await moveOrder(id, to);
  if (!problem) {
    after(() => notifyOrder({ id }, to));
    if (to === "CONFIRMED") updateTag(CATALOG_TAG); // Stock changed.
  }
  return finish(problem);
}

export async function recordCashPayment(
  input: z.input<typeof orderIdSchema>,
): Promise<ActionResult> {
  await requireAdmin();
  return finish(await recordCash(orderIdSchema.parse(input).id));
}

export async function cancelAnOrder(
  input: z.input<typeof cancelOrderSchema>,
): Promise<ActionResult> {
  await requireAdmin();
  const { id, ...details } = cancelOrderSchema.parse(input);
  const problem = await cancelOrder(id, details);
  if (!problem) {
    after(() => notifyOrder({ id }, "CANCELLED"));
    updateTag(CATALOG_TAG);
  }
  return finish(problem);
}

export async function recordOrderRefund(
  input: z.input<typeof refundSchema>,
): Promise<ActionResult> {
  await requireAdmin();
  const { id, note } = refundSchema.parse(input);
  return finish(await recordRefund(id, note));
}

export async function markAsSorted(
  input: z.input<typeof clearAttentionSchema>,
): Promise<ActionResult> {
  await requireAdmin();
  const { id, seen } = clearAttentionSchema.parse(input);
  return finish(await clearAttention(id, seen));
}
