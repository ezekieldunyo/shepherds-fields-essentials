/** Sales reports for the owner (A-12), in Ghana time. Server-only. */
import type { Prisma } from "@/generated/prisma/client";
import { getSales } from "./admin-dashboard";
import { countedOrder } from "./admin-orders";
import { ghanaDayStart, ghanaMonthStart, ghanaWeekStart } from "./dates";
import { db } from "./db";

export const REPORT_DAYS = 30;
const BEST_SHOWN = 10;
const SLOW_SHOWN = 20;

async function getPeriod(since: Date) {
  const [sales, orders] = await Promise.all([
    getSales(since),
    db.order.count({
      where: { AND: [countedOrder, { createdAt: { gte: since } }] },
    }),
  ]);
  return { since, revenue: sales.amount, orders };
}

/** Orders whose items left the shop's stock. */
const sold = {
  status: { notIn: ["PENDING", "CANCELLED"] },
} satisfies Prisma.OrderWhereInput;

type Seller = { id: string; name: string; quantity: number };

/** Adds up the sizes of each product, most sold first. */
export function rankProducts(sizes: Seller[]): Seller[] {
  const products = new Map<string, Seller>();
  for (const size of sizes) {
    const before = products.get(size.id)?.quantity ?? 0;
    products.set(size.id, { ...size, quantity: before + size.quantity });
  }
  return [...products.values()].sort(
    (a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name),
  );
}

async function getBestSellers(since: Date) {
  const sizes = await db.orderItem.groupBy({
    by: ["variantId"],
    where: { order: { ...sold, createdAt: { gte: since } } },
    _sum: { quantity: true },
  });
  const variants = await db.productVariant.findMany({
    where: { id: { in: sizes.map((size) => size.variantId) } },
    select: { id: true, product: { select: { id: true, name: true } } },
  });
  const productOf = new Map(variants.map((v) => [v.id, v.product]));
  return rankProducts(
    sizes.flatMap(({ variantId, _sum }) => {
      const product = productOf.get(variantId);
      return product ? [{ ...product, quantity: _sum.quantity ?? 0 }] : [];
    }),
  ).slice(0, BEST_SHOWN);
}

/** Products customers can buy now but nobody has, the oldest first. */
async function getSlowMovers(since: Date) {
  const where: Prisma.ProductWhereInput = {
    isActive: true,
    variants: {
      some: { isActive: true, stock: { gt: 0 } },
      none: {
        orderItems: {
          some: { order: { ...sold, createdAt: { gte: since } } },
        },
      },
    },
  };
  const [count, products] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({
      where,
      select: {
        id: true,
        name: true,
        createdAt: true,
        variants: {
          select: {
            stock: true,
            isActive: true,
            orderItems: {
              where: { order: sold },
              select: { order: { select: { createdAt: true } } },
              orderBy: { order: { createdAt: "desc" } },
              take: 1,
            },
          },
        },
      },
      orderBy: [{ createdAt: "asc" }, { name: "asc" }],
      take: SLOW_SHOWN,
    }),
  ]);
  return {
    count,
    products: products.map(({ id, name, createdAt, variants }) => {
      const dates = variants.flatMap((v) =>
        v.orderItems.map((item) => item.order.createdAt.getTime()),
      );
      return {
        id,
        name,
        added: createdAt,
        lastSold: dates.length > 0 ? new Date(Math.max(...dates)) : null,
        stock: variants
          .filter((v) => v.isActive)
          .reduce((sum, v) => sum + v.stock, 0),
      };
    }),
  };
}

export async function getReports(now = new Date()) {
  const since = ghanaDayStart(now, REPORT_DAYS - 1); // Today counts as a day.
  const [today, week, month, best, slow] = await Promise.all([
    getPeriod(ghanaDayStart(now)),
    getPeriod(ghanaWeekStart(now)),
    getPeriod(ghanaMonthStart(now)),
    getBestSellers(since),
    getSlowMovers(since),
  ]);
  return { today, week, month, best, slow };
}
