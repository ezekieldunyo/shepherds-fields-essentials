/** The owner's side of products and stock (A-02 to A-04). Server-only. */
import type { Prisma } from "@/generated/prisma/client";
import { getLowStockThreshold } from "./catalog";
import { cloudinarySrc } from "./cloudinary";
import { db } from "./db";
import { isUniqueClash } from "./db-errors";
import { compareVariants } from "./listing";
import { toCedisInput } from "./money";
import { freeSlug, slugify } from "./slug";
import { stockChange } from "./stock";
import type {
  adjustStockSchema,
  ProductData,
  ProductFilters,
} from "./validation/admin-products";
import type { z } from "zod";

export const PRODUCTS_PER_PAGE = 20;
const transaction = { maxWait: 10_000, timeout: 20_000 };

/** One page of products, newest first, hidden ones too. */
export async function listProducts({ q, low, page }: ProductFilters) {
  const words = q.split(/\s+/).filter(Boolean);
  const where: Prisma.ProductWhereInput = {
    AND: words.map((word) => {
      // In SQL LIKE, % and _ are wildcards; match them literally.
      const contains = word.replace(/[\\%_]/g, "\\$&");
      return {
        OR: [
          { name: { contains, mode: "insensitive" } },
          { brand: { contains, mode: "insensitive" } },
        ],
      };
    }),
  };
  const threshold = await getLowStockThreshold();
  if (low) {
    where.isActive = true;
    where.variants = { some: { isActive: true, stock: { lte: threshold } } };
  }
  const rows = await db.product.findMany({
    where,
    select: {
      id: true,
      name: true,
      brand: true,
      isActive: true,
      category: { select: { name: true } },
      images: {
        select: { publicId: true },
        orderBy: { sortOrder: "asc" },
        take: 1,
      },
      variants: {
        where: { isActive: true },
        select: { price: true, stock: true },
      },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * PRODUCTS_PER_PAGE,
    take: PRODUCTS_PER_PAGE + 1,
  });
  return {
    hasMore: rows.length > PRODUCTS_PER_PAGE,
    products: rows.slice(0, PRODUCTS_PER_PAGE).map((p) => {
      const prices = p.variants.map((v) => v.price);
      return {
        id: p.id,
        name: p.name,
        brand: p.brand,
        category: p.category.name,
        isActive: p.isActive,
        image: p.images[0] ? cloudinarySrc(p.images[0].publicId) : null,
        price: prices.length > 0 ? Math.min(...prices) : null,
        hasOtherPrices: new Set(prices).size > 1,
        stock: p.variants.reduce((sum, v) => sum + v.stock, 0),
        isLow: p.variants.some((v) => v.stock <= threshold),
      };
    }),
  };
}

export async function listCategories() {
  return db.category.findMany({
    select: { id: true, name: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
}

/** A product as the edit form needs it, or null. */
export async function getProductForEdit(id: string) {
  const product = await db.product.findUnique({
    where: { id },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: { include: { _count: { select: { orderItems: true } } } },
    },
  });
  if (!product) return null;
  return {
    id: product.id,
    slug: product.slug,
    /** Changes with every save. */
    version: product.updatedAt.toISOString(),
    name: product.name,
    categoryId: product.categoryId,
    brand: product.brand ?? "",
    description: product.description,
    gender: product.gender ?? "",
    isNew: product.isNew,
    onSale: product.onSale,
    isActive: product.isActive,
    photos: product.images.map(({ publicId }) => ({
      publicId,
      src: cloudinarySrc(publicId),
    })),
    variants: product.variants.sort(compareVariants).map((v) => ({
      id: v.id,
      label: v.label,
      price: toCedisInput(v.price),
      compareAt: v.compareAt === null ? "" : toCedisInput(v.compareAt),
      sku: v.sku ?? "",
      isActive: v.isActive,
      stock: v.stock,
      /** Can be hidden but not removed: old orders still need it. */
      hasOrders: v._count.orderItems > 0,
    })),
  };
}

export type ProductForEdit = NonNullable<
  Awaited<ReturnType<typeof getProductForEdit>>
>;

/** A save that can't go ahead, with a message for one field or the form. */
class SaveProblem extends Error {
  constructor(
    message: string,
    readonly field?: string,
  ) {
    super(message);
  }
}

export type SaveProductResult =
  /** `unusedPhotos` can be deleted from Cloudinary. */
  | { ok: true; unusedPhotos: string[] }
  | { ok: false; message: string; field?: string };

/** Creates or changes a product with its photos and sizes, all or nothing. */
export async function saveProduct(
  data: ProductData,
): Promise<SaveProductResult> {
  try {
    const unusedPhotos = await db.$transaction(
      (tx) => save(tx, data),
      transaction,
    );
    return { ok: true, unusedPhotos };
  } catch (error) {
    if (error instanceof SaveProblem) {
      return { ok: false, message: error.message, field: error.field };
    }
    if (isUniqueClash(error)) {
      return {
        ok: false,
        message: "Someone else just saved the same thing. Please try again.",
      };
    }
    throw error;
  }
}

async function save(tx: Prisma.TransactionClient, data: ProductData) {
  const { id, photos, variants, removedVariantIds, ...fields } = data;

  const category = await tx.category.findUnique({
    where: { id: fields.categoryId },
    select: { id: true },
  });
  if (!category) throw new SaveProblem("Choose a category.", "categoryId");
  await checkSkus(tx, variants);

  let productId: string;
  let oldPhotos: string[] = [];
  if (id) {
    const existing = await tx.product.findUnique({
      where: { id },
      select: { images: { select: { publicId: true } } },
    });
    if (!existing) throw new SaveProblem("This product was deleted.");
    productId = id;
    oldPhotos = existing.images.map((image) => image.publicId);
    // The web address stays the same when the name changes, so links sent to
    // customers keep working.
    await tx.product.update({ where: { id }, data: fields });
  } else {
    const slug = slugify(fields.name);
    const similar = await tx.product.findMany({
      where: { slug: { startsWith: slug } },
      select: { slug: true },
    });
    const product = await tx.product.create({
      data: {
        ...fields,
        slug: freeSlug(
          slug,
          similar.map((p) => p.slug),
        ),
      },
      select: { id: true },
    });
    productId = product.id;
  }

  if (oldPhotos.join() !== photos.join()) {
    await tx.productImage.deleteMany({ where: { productId } });
    await tx.productImage.createMany({
      data: photos.map((publicId, sortOrder) => ({
        productId,
        publicId,
        sortOrder,
      })),
    });
  }

  await removeVariants(tx, productId, removedVariantIds);
  for (const { id: variantId, stock, ...variant } of variants) {
    if (variantId) {
      const { count } = await tx.productVariant.updateMany({
        where: { id: variantId, productId },
        data: variant,
      });
      if (count !== 1) {
        throw new SaveProblem(
          "A size was removed on another phone. Close this page, open the product again and retry.",
        );
      }
    } else {
      await tx.productVariant.create({
        data: {
          ...variant,
          productId,
          stock,
          ...(stock > 0 && {
            stockMoves: {
              create: {
                change: stock,
                reason: "RESTOCK",
                note: "Opening stock",
              },
            },
          }),
        },
      });
    }
  }
  return oldPhotos.filter((photo) => !photos.includes(photo));
}

async function checkSkus(
  tx: Prisma.TransactionClient,
  variants: ProductData["variants"],
) {
  const skus = variants.flatMap((v) => (v.sku ? [v.sku] : []));
  if (skus.length === 0) return;
  const taken = await tx.productVariant.findMany({
    where: { sku: { in: skus } },
    select: { id: true, sku: true, product: { select: { name: true } } },
  });
  for (const { id, sku, product } of taken) {
    const index = variants.findIndex((v) => v.sku === sku && v.id !== id);
    if (index >= 0) {
      throw new SaveProblem(
        `This code is already used by ${product.name}.`,
        `variants.${index}.sku`,
      );
    }
  }
}

/** Deletes sizes that were never ordered, with their stock history. */
async function removeVariants(
  tx: Prisma.TransactionClient,
  productId: string,
  ids: string[],
) {
  if (ids.length === 0) return;
  const ordered = await tx.orderItem.findFirst({
    where: { variantId: { in: ids } },
    select: { variant: { select: { label: true } } },
  });
  if (ordered) {
    throw new SaveProblem(
      `${ordered.variant.label} has been ordered, so it can't be removed. Untick "Show in shop" for it instead.`,
    );
  }
  await tx.stockMovement.deleteMany({
    where: { variantId: { in: ids }, variant: { productId } },
  });
  await tx.productVariant.deleteMany({ where: { id: { in: ids }, productId } });
}

export type DeleteProductResult =
  | { ok: true; photos: string[] }
  /** Old orders still need it, so it can only be hidden. */
  | { ok: false };

export async function deleteProduct(id: string): Promise<DeleteProductResult> {
  return db.$transaction(async (tx) => {
    const ordered = await tx.orderItem.findFirst({
      where: { variant: { productId: id } },
      select: { id: true },
    });
    if (ordered) return { ok: false };
    const images = await tx.productImage.findMany({
      where: { productId: id },
      select: { publicId: true },
    });
    await tx.stockMovement.deleteMany({
      where: { variant: { productId: id } },
    });
    // Sizes and photos go with it. Deleting twice is fine.
    await tx.product.deleteMany({ where: { id } });
    return { ok: true, photos: images.map((image) => image.publicId) };
  }, transaction);
}

/** Changes a size's stock and logs why (A-04). Null when it worked. */
export async function adjustStock({
  variantId,
  kind,
  quantity,
  note,
}: z.output<typeof adjustStockSchema>): Promise<string | null> {
  return db.$transaction(async (tx) => {
    const [row] = await tx.$queryRaw<{ stock: number }[]>`
      SELECT "stock" FROM "ProductVariant" WHERE "id" = ${variantId} FOR UPDATE`;
    if (!row)
      return "This size was removed. Go back and open the product again.";
    const change = stockChange(kind, quantity, row.stock);
    if (change === 0) return null;
    await tx.productVariant.update({
      where: { id: variantId },
      data: { stock: { increment: change } },
    });
    await tx.stockMovement.create({
      data: {
        variantId,
        change,
        reason: kind === "add" ? "RESTOCK" : "CORRECTION",
        note,
      },
    });
    return null;
  }, transaction);
}
