/** The owner's list of customers (A-10). Server-only. */
import type { Prisma } from "@/generated/prisma/client";
import { countedOrder } from "./admin-orders";
import { db } from "./db";
import type { CustomerFilters } from "./validation/admin-shop";

export const CUSTOMERS_PER_PAGE = 20;

/** Search by part of a name, or a phone number however it's typed. */
export function customerSearch(q: string): Prisma.CustomerWhereInput {
  if (/^[\d\s+().-]+$/.test(q)) {
    // Stored as +233…, so drop the 0 or 233 it may start with.
    const digits = q.replace(/\D/g, "").replace(/^(00233|233|0)/, "");
    return { phone: { contains: digits } };
  }
  return {
    AND: q
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => ({
        name: {
          // In SQL LIKE, % and _ are wildcards; match them literally.
          contains: word.replace(/[\\%_]/g, "\\$&"),
          mode: "insensitive",
        },
      })),
  };
}

/** Orders that count and money received (after refunds) for some customers. */
async function getTotals(customerIds: string[]) {
  const [orders, payments] = await Promise.all([
    db.order.groupBy({
      by: ["customerId"],
      where: { AND: [countedOrder, { customerId: { in: customerIds } }] },
      _count: true,
    }),
    db.payment.findMany({
      where: { status: "PAID", order: { customerId: { in: customerIds } } },
      select: { amount: true, order: { select: { customerId: true } } },
    }),
  ]);
  return (id: string) => ({
    orders: orders.find((row) => row.customerId === id)?._count ?? 0,
    spent: payments
      .filter((payment) => payment.order.customerId === id)
      .reduce((sum, payment) => sum + payment.amount, 0),
  });
}

/** One page of customers, the latest to order first. */
export async function listCustomers({ q, page }: CustomerFilters) {
  // Grouping orders finds everyone: customers are saved with their first order.
  const groups = await db.order.groupBy({
    by: ["customerId"],
    where: { customer: customerSearch(q) },
    _max: { createdAt: true },
    orderBy: [{ _max: { createdAt: "desc" } }, { customerId: "asc" }],
    skip: (page - 1) * CUSTOMERS_PER_PAGE,
    take: CUSTOMERS_PER_PAGE + 1, // One extra tells us if there's another page.
  });
  const shown = groups.slice(0, CUSTOMERS_PER_PAGE);
  const ids = shown.map((group) => group.customerId);
  const [people, totals] = await Promise.all([
    db.customer.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true, phone: true },
    }),
    getTotals(ids),
  ]);
  const byId = new Map(people.map((person) => [person.id, person]));
  return {
    hasMore: groups.length > CUSTOMERS_PER_PAGE,
    customers: shown.flatMap(({ customerId, _max }) => {
      const person = byId.get(customerId);
      return person
        ? [{ ...person, ...totals(customerId), lastOrder: _max.createdAt }]
        : [];
    }),
  };
}

export async function getCustomer(id: string) {
  const [customer, totals] = await Promise.all([
    db.customer.findUnique({
      where: { id },
      select: { id: true, name: true, phone: true },
    }),
    getTotals([id]),
  ]);
  return customer && { ...customer, ...totals(id) };
}
