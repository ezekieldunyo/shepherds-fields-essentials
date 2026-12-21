import type { Metadata } from "next";
import { PromoList } from "@/components/admin/PromoList";
import { requireAdmin } from "@/lib/auth";
import { formatDay } from "@/lib/dates";
import { formatGHS, toCedisInput } from "@/lib/money";
import { listPromos } from "@/lib/promos";
import { lastDay } from "@/lib/validation/admin-shop";

export const metadata: Metadata = { title: "Promo codes" };

type Promo = Awaited<ReturnType<typeof listPromos>>[number];

function describe(promo: Promo): string[] {
  const { type, value, minSpend, maxUses, usedCount, expiresAt } = promo;
  return [
    type === "PERCENT" ? `${value}% off` : `${formatGHS(value)} off`,
    minSpend > 0 && `Spend ${formatGHS(minSpend)} or more`,
    expiresAt && `Last day: ${formatDay(new Date(lastDay(expiresAt)))}`,
    maxUses === null
      ? `Used ${usedCount} ${usedCount === 1 ? "time" : "times"}`
      : `Used ${usedCount} of ${maxUses} ${maxUses === 1 ? "time" : "times"}`,
  ].filter((line) => typeof line === "string");
}

function problem(promo: Promo, now: Date): string | null {
  if (!promo.isActive) return "Off";
  if (promo.expiresAt && promo.expiresAt <= now) return "Ended";
  if (promo.maxUses !== null && promo.usedCount >= promo.maxUses)
    return "Used up";
  return null;
}

export default async function PromosPage() {
  await requireAdmin();
  const promos = await listPromos();
  const now = new Date();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-brand">Promo codes</h1>
        <p>A code counts as used when its order is confirmed.</p>
      </div>
      <PromoList
        promos={promos.map((promo) => ({
          id: promo.id,
          code: promo.code,
          type: promo.type,
          value:
            promo.type === "PERCENT"
              ? String(promo.value)
              : toCedisInput(promo.value),
          minSpend: promo.minSpend > 0 ? toCedisInput(promo.minSpend) : "",
          maxUses: promo.maxUses === null ? "" : String(promo.maxUses),
          expiresOn: lastDay(promo.expiresAt),
          isActive: promo.isActive,
          hasOrders: promo.hasOrders,
          details: describe(promo),
          problem: problem(promo, now),
        }))}
      />
    </div>
  );
}
