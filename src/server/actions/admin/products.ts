"use server";

import { updateTag } from "next/cache";
import { after } from "next/server";
import type { z } from "zod";
import { adjustStock, deleteProduct, saveProduct } from "@/lib/admin-products";
import { requireAdmin } from "@/lib/auth";
import { CATALOG_TAG } from "@/lib/catalog";
import {
  deletePhotos,
  signPhotoUpload,
  type PhotoUpload,
} from "@/lib/cloudinary-upload";
import {
  adjustStockSchema,
  productIdSchema,
  productSchema,
  type AdjustStockInput,
  type ProductInput,
} from "@/lib/validation/admin-products";
import { errorsByPath } from "@/lib/validation/errors";
import { CHECK_FIELDS, type ActionResult } from "./result";

/** Lets the phone send one photo straight to Cloudinary. */
export async function startPhotoUpload(): Promise<PhotoUpload> {
  await requireAdmin();
  return signPhotoUpload();
}

export async function saveProductForm(
  input: ProductInput,
): Promise<ActionResult> {
  await requireAdmin();
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: CHECK_FIELDS,
      errors: errorsByPath(parsed.error),
    };
  }
  const result = await saveProduct(parsed.data);
  if (!result.ok) {
    const { message, field } = result;
    return field
      ? { ok: false, message: CHECK_FIELDS, errors: { [field]: message } }
      : { ok: false, message };
  }
  after(() => deletePhotos(result.unusedPhotos));
  updateTag(CATALOG_TAG);
  return { ok: true };
}

export async function deleteProductForever(
  input: z.input<typeof productIdSchema>,
): Promise<ActionResult> {
  await requireAdmin();
  const result = await deleteProduct(productIdSchema.parse(input).id);
  if (!result.ok) {
    return {
      ok: false,
      message:
        'Customers have ordered this product, so it can\'t be deleted. Untick "Show in shop" and save to hide it.',
    };
  }
  after(() => deletePhotos(result.photos));
  updateTag(CATALOG_TAG);
  return { ok: true };
}

export async function changeStock(
  input: AdjustStockInput,
): Promise<ActionResult> {
  await requireAdmin();
  const parsed = adjustStockSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0].message };
  }
  const problem = await adjustStock(parsed.data);
  if (problem) return { ok: false, message: problem };
  updateTag(CATALOG_TAG);
  return { ok: true };
}
