/** Promo codes: the owner's side (A-11) and counting uses. Server-only. */
import type { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "./db";
import { isUniqueClash } from "./db-errors";
import type { promoSchema } from "./validation/admin-shop";

/**
 * Counts an order that used a promo code: `1` when the order is confirmed and
 * `-1` when a confirmed order is cancelled. Must run in the same transaction
 * as the status change, so each order counts once.
 */
export async function countPromoUse(
  tx: Prisma.TransactionClient,
  promoCodeId: string | null,
  change: 1 | -1,
): Promise<void> {
  if (!promoCodeId) return;
  await tx.promoCode.updateMany({
    where: { id: promoCodeId, ...(change < 0 && { usedCount: { gt: 0 } }) },
    data: { usedCount: { increment: change } },
  });
}

/** All codes: the ones switched on first, then by name. */
export async function listPromos() {
  const promos = await db.promoCode.findMany({
    include: { _count: { select: { orders: true } } },
    orderBy: [{ isActive: "desc" }, { code: "asc" }],
  });
  return promos.map(({ _count, ...promo }) => ({
    ...promo,
    hasOrders: _count.orders > 0,
  }));
}

/** Null when it worked, or a message about the code. */
export async function savePromo({
  id,
  expiresOn: expiresAt,
  ...fields
}: z.output<typeof promoSchema>): Promise<string | null> {
  const data = { ...fields, expiresAt };
  try {
    if (!id) {
      await db.promoCode.create({ data });
      return null;
    }
    // Old orders show their code, so a used one keeps its name.
    const { count } = await db.promoCode.updateMany({
      where: { id, OR: [{ code: data.code }, { orders: { none: {} } }] },
      data,
    });
    return count === 1
      ? null
      : "This code can't be renamed any more. Go back and add a new code instead.";
  } catch (error) {
    if (isUniqueClash(error)) return "You already have this code.";
    throw error;
  }
}

/** False when old orders still need it, so it can only be switched off. */
export function deletePromo(id: string): Promise<boolean> {
  return db.$transaction(async (tx) => {
    // Waits for an order being placed with it right now.
    await tx.$queryRaw`SELECT "id" FROM "PromoCode" WHERE "id" = ${id} FOR UPDATE`;
    if (await tx.order.findFirst({ where: { promoCodeId: id } })) return false;
    await tx.promoCode.deleteMany({ where: { id } });
    return true;
  });
}
