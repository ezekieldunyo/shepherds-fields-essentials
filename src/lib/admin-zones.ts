/** The owner's side of delivery areas (A-09). Server-only. */
import type { z } from "zod";
import { db } from "./db";
import type { zoneSchema } from "./validation/admin-shop";

/** All areas in the order customers see them, switched-off ones too. */
export async function listZones() {
  const zones = await db.deliveryZone.findMany({
    include: { _count: { select: { orders: true } } },
    orderBy: [{ fee: "asc" }, { name: "asc" }],
  });
  return zones.map(({ _count, ...zone }) => ({
    ...zone,
    hasOrders: _count.orders > 0,
  }));
}

/** Null when it worked, or a message about the name. */
export async function saveZone({
  id,
  ...data
}: z.output<typeof zoneSchema>): Promise<string | null> {
  const sameName = await db.deliveryZone.findFirst({
    where: {
      name: { equals: data.name, mode: "insensitive" },
      ...(id && { id: { not: id } }),
    },
    select: { id: true },
  });
  if (sameName) return "You already have an area with this name.";
  if (!id) {
    await db.deliveryZone.create({ data });
    return null;
  }
  const { count } = await db.deliveryZone.updateMany({ where: { id }, data });
  return count === 1
    ? null
    : "This area was deleted. Go back and add it again.";
}

/** False when old orders still need it, so it can only be switched off. */
export function deleteZone(id: string): Promise<boolean> {
  return db.$transaction(async (tx) => {
    // Waits for an order being placed with it right now.
    await tx.$queryRaw`SELECT "id" FROM "DeliveryZone" WHERE "id" = ${id} FOR UPDATE`;
    if (await tx.order.findFirst({ where: { deliveryZoneId: id } })) {
      return false;
    }
    await tx.deliveryZone.deleteMany({ where: { id } });
    return true;
  });
}
