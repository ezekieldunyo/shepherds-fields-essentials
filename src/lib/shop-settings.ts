/**
 * Shop details the owner can change on the admin Settings page (A-14).
 * Server-only. Pages use the cached `getShopSettings` in `catalog.ts`.
 */
import { db } from "./db";
import { SETTING_KEYS } from "./settings";
import { site } from "./site";
import { DEFAULT_LOW_STOCK_THRESHOLD } from "./stock";

export type ShopSettings = {
  /** E.164, for orders and questions. */
  whatsapp: string;
  /** E.164, for "Call / WhatsApp". */
  phones: string[];
  pickupAddress: string;
  lowStockThreshold: number;
};

function parsePhones(value: string | undefined): string[] | null {
  try {
    const phones: unknown = JSON.parse(value ?? "");
    return Array.isArray(phones) &&
      phones.length > 0 &&
      phones.every((phone) => typeof phone === "string")
      ? phones
      : null;
  } catch {
    return null;
  }
}

/** Anything missing or broken falls back to the shop's original details. */
export function parseSettings(
  rows: { key: string; value: string }[],
): ShopSettings {
  const values = new Map(rows.map((row) => [row.key, row.value]));
  const threshold = values.get(SETTING_KEYS.lowStockThreshold) ?? "";
  return {
    whatsapp: values.get(SETTING_KEYS.whatsappNumber) || site.whatsapp,
    phones: parsePhones(values.get(SETTING_KEYS.shopPhones)) ?? [
      ...site.phones,
    ],
    pickupAddress: values.get(SETTING_KEYS.pickupAddress) || site.location,
    lowStockThreshold: /^\d+$/.test(threshold)
      ? Number(threshold)
      : DEFAULT_LOW_STOCK_THRESHOLD,
  };
}

/** The settings as they are now, not from the page cache. */
export async function readShopSettings(): Promise<ShopSettings> {
  return parseSettings(await db.setting.findMany());
}

export async function saveShopSettings(settings: ShopSettings): Promise<void> {
  const rows = {
    [SETTING_KEYS.whatsappNumber]: settings.whatsapp,
    [SETTING_KEYS.shopPhones]: JSON.stringify(settings.phones),
    [SETTING_KEYS.pickupAddress]: settings.pickupAddress,
    [SETTING_KEYS.lowStockThreshold]: String(settings.lowStockThreshold),
  };
  await db.$transaction(
    Object.entries(rows).map(([key, value]) =>
      db.setting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      }),
    ),
  );
}
