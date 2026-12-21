import type { Metadata } from "next";
import { ZoneList } from "@/components/admin/ZoneList";
import { listZones } from "@/lib/admin-zones";
import { requireAdmin } from "@/lib/auth";
import { formatGHS, toCedisInput } from "@/lib/money";

export const metadata: Metadata = { title: "Delivery areas" };

export default async function ZonesPage() {
  await requireAdmin();
  const zones = await listZones();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-brand">Delivery areas</h1>
        <p>Customers pick one of these at checkout and pay its fee.</p>
      </div>
      <ZoneList
        zones={zones.map(({ id, name, fee, isActive, hasOrders }) => ({
          id,
          name,
          fee: toCedisInput(fee),
          feeText: fee === 0 ? "Free" : formatGHS(fee),
          isActive,
          hasOrders,
        }))}
      />
    </div>
  );
}
