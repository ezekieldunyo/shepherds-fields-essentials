/**
 * Keys of the `Setting` table (key/value strings). Seeded in prisma/seed.ts;
 * edited by the owner on the admin Settings page (Phase 7).
 */
export const SETTING_KEYS = {
  /** JSON array of E.164 numbers for "Call/WhatsApp". */
  shopPhones: "shop.phones",
  /** E.164 WhatsApp number for orders. */
  whatsappNumber: "shop.whatsapp",
  pickupAddress: "shop.pickupAddress",
  /** Whole number; a variant at or below this stock counts as low stock. */
  lowStockThreshold: "stock.lowThreshold",
} as const;

export type SettingKey = (typeof SETTING_KEYS)[keyof typeof SETTING_KEYS];
