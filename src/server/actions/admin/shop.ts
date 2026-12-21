"use server";

import { refresh, updateTag } from "next/cache";
import type { z } from "zod";
import { deleteZone, saveZone } from "@/lib/admin-zones";
import { requireAdmin } from "@/lib/auth";
import { CATALOG_TAG } from "@/lib/catalog";
import { deletePromo, savePromo } from "@/lib/promos";
import { saveShopSettings } from "@/lib/shop-settings";
import {
  idSchema,
  promoSchema,
  settingsSchema,
  zoneSchema,
  type PromoInput,
  type SettingsInput,
  type ZoneInput,
} from "@/lib/validation/admin-shop";
import { errorsByPath } from "@/lib/validation/errors";
import { CHECK_FIELDS, type ActionResult } from "./result";

const badFields = (errors: Record<string, string>): ActionResult => ({
  ok: false,
  message: CHECK_FIELDS,
  errors,
});

export async function saveDeliveryArea(
  input: ZoneInput,
): Promise<ActionResult> {
  await requireAdmin();
  const parsed = zoneSchema.safeParse(input);
  if (!parsed.success) return badFields(errorsByPath(parsed.error));
  const problem = await saveZone(parsed.data);
  if (problem) return badFields({ name: problem });
  updateTag(CATALOG_TAG);
  return { ok: true };
}

export async function deleteDeliveryArea(
  input: z.input<typeof idSchema>,
): Promise<ActionResult> {
  await requireAdmin();
  if (!(await deleteZone(idSchema.parse(input).id))) {
    return {
      ok: false,
      message:
        "Customers have ordered to this area, so it can't be deleted. Switch it off instead.",
    };
  }
  updateTag(CATALOG_TAG);
  return { ok: true };
}

export async function savePromoCode(input: PromoInput): Promise<ActionResult> {
  await requireAdmin();
  const parsed = promoSchema.safeParse(input);
  if (!parsed.success) return badFields(errorsByPath(parsed.error));
  const problem = await savePromo(parsed.data);
  if (problem) return badFields({ code: problem });
  refresh();
  return { ok: true };
}

export async function deletePromoCode(
  input: z.input<typeof idSchema>,
): Promise<ActionResult> {
  await requireAdmin();
  if (!(await deletePromo(idSchema.parse(input).id))) {
    return {
      ok: false,
      message:
        "Customers have used this code, so it can't be deleted. Switch it off instead.",
    };
  }
  refresh();
  return { ok: true };
}

export async function saveSettings(
  input: SettingsInput,
): Promise<ActionResult> {
  await requireAdmin();
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return badFields(errorsByPath(parsed.error));
  await saveShopSettings(parsed.data);
  updateTag(CATALOG_TAG);
  return { ok: true };
}
