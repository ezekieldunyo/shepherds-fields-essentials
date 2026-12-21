import type { Prisma } from "@/generated/prisma/client";

export type StockStatus = "in" | "low" | "out";

/** Used if the `stock.lowThreshold` setting is missing or not a number. */
export const DEFAULT_LOW_STOCK_THRESHOLD = 3;

/** A variant at or below the threshold (but above zero) is "low" (C-05). */
export function stockStatus(stock: number, lowThreshold: number): StockStatus {
  if (stock <= 0) return "out";
  return stock <= lowThreshold ? "low" : "in";
}

type SaleItem = {
  variantId: string;
  quantity: number;
  productName: string;
  variantLabel: string;
};

/**
 * Takes an order's items out of stock and logs each one as a SALE. Takes
 * everything or nothing: if any item is short, stock isn't touched and the
 * short items are returned. Must run inside a transaction.
 */
export async function takeStock(
  tx: Prisma.TransactionClient,
  orderId: string,
  items: SaleItem[],
): Promise<SaleItem[]> {
  const ids = items.map((item) => item.variantId);
  // Locks the rows so two orders can't both take the last one. Always locking
  // in the same order stops two orders from blocking each other.
  const rows = await tx.$queryRaw<{ id: string; stock: number }[]>`
    SELECT "id", "stock" FROM "ProductVariant"
    WHERE "id" = ANY(${ids}) ORDER BY "id" FOR UPDATE`;
  const stock = new Map(rows.map((row) => [row.id, row.stock]));
  const short = items.filter(
    (item) => (stock.get(item.variantId) ?? 0) < item.quantity,
  );
  if (short.length > 0) return short;

  for (const { variantId, quantity } of items) {
    const { count } = await tx.productVariant.updateMany({
      where: { id: variantId, stock: { gte: quantity } },
      data: { stock: { decrement: quantity } },
    });
    // Undoes the whole transaction. Can't happen while the rows are locked.
    if (count !== 1) throw new Error(`Stock changed for variant ${variantId}`);
  }
  await tx.stockMovement.createMany({
    data: items.map(({ variantId, quantity }) => ({
      variantId,
      change: -quantity,
      reason: "SALE" as const,
      orderId,
    })),
  });
  return [];
}

/**
 * Puts a cancelled order's items back in stock and logs each one as a CANCEL.
 * Must run inside a transaction, and only for an order that took stock.
 */
export async function returnStock(
  tx: Prisma.TransactionClient,
  orderId: string,
  items: Pick<SaleItem, "variantId" | "quantity">[],
): Promise<void> {
  // The same order as the lock in `takeStock`, so the two can't deadlock.
  const sorted = [...items].sort((a, b) =>
    a.variantId < b.variantId ? -1 : 1,
  );
  for (const { variantId, quantity } of sorted) {
    await tx.productVariant.update({
      where: { id: variantId },
      data: { stock: { increment: quantity } },
    });
  }
  await tx.stockMovement.createMany({
    data: items.map(({ variantId, quantity }) => ({
      variantId,
      change: quantity,
      reason: "CANCEL" as const,
      orderId,
    })),
  });
}

/**
 * How much stock changes: "add" puts new stock on top, "set" makes it what the
 * owner counted.
 */
export function stockChange(
  kind: "add" | "set",
  quantity: number,
  current: number,
): number {
  return kind === "add" ? quantity : quantity - current;
}
