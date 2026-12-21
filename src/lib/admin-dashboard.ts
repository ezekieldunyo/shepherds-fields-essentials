/** Numbers for the admin dashboard. Server-only. */
import { toConfirm } from "./admin-orders";
import { getLowStockThreshold } from "./catalog";
import { ghanaDayStart } from "./dates";
import { db } from "./db";

const LOW_STOCK_SHOWN = 10;

/** Money received since a moment: payments that weren't refunded. */
export async function getSales(since: Date) {
  const { _sum, _count } = await db.payment.aggregate({
    where: { status: "PAID", createdAt: { gte: since } },
    _sum: { amount: true },
    _count: true,
  });
  return { amount: _sum.amount ?? 0, payments: _count };
}

export async function getDashboard() {
  const lowStock = {
    stock: { lte: await getLowStockThreshold() },
    isActive: true,
    product: { isActive: true },
  };
  const [today, pending, flagged, lowCount, low] = await Promise.all([
    getSales(ghanaDayStart(new Date())),
    db.order.count({ where: toConfirm }),
    db.order.findMany({
      where: { attentionNote: { not: null } },
      select: { id: true, orderNumber: true, attentionNote: true },
      orderBy: { updatedAt: "desc" },
      take: 20,
    }),
    db.productVariant.count({ where: lowStock }),
    db.productVariant.findMany({
      where: lowStock,
      select: {
        id: true,
        label: true,
        stock: true,
        product: { select: { id: true, name: true } },
      },
      orderBy: [{ stock: "asc" }, { product: { name: "asc" } }],
      take: LOW_STOCK_SHOWN,
    }),
  ]);
  return { today, pending, flagged, lowCount, low };
}
