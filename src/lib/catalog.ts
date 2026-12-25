/**
 * Public catalogue reads. Server-only.
 *
 * Results are cached and refreshed about once a minute, so prices and stock
 * on a page can be slightly old. Checkout always re-reads them (Phase 3).
 * Admin changes (Phase 6) should call `updateTag(CATALOG_TAG)` to show at once.
 *
 * Hidden products (isActive: false) and products with no active variant are
 * never returned.
 */
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { cloudinarySrc } from "./cloudinary";
import { db } from "./db";
import { compareVariants, salePriceWas, type ProductCardData } from "./listing";
import { formatGHS } from "./money";
import { homeShareImage, productShareImage } from "./share-image";
import { readShopSettings } from "./shop-settings";
import { stockStatus, type StockStatus } from "./stock";

export const CATALOG_TAG = "catalog";

const visible = {
  isActive: true,
  variants: { some: { isActive: true } },
} satisfies Prisma.ProductWhereInput;

const newestFirst = [
  { createdAt: "desc" },
  { id: "desc" },
] satisfies Prisma.ProductOrderByWithRelationInput[];

const cardSelect = {
  slug: true,
  name: true,
  brand: true,
  gender: true,
  isNew: true,
  onSale: true,
  category: { select: { slug: true } },
  images: {
    select: { publicId: true, alt: true },
    orderBy: { sortOrder: "asc" },
    take: 1,
  },
  variants: {
    select: { label: true, price: true, compareAt: true, stock: true },
    where: { isActive: true },
  },
} satisfies Prisma.ProductSelect;

type CardRow = Prisma.ProductGetPayload<{ select: typeof cardSelect }>;

function toImage(image: { publicId: string; alt: string }, name: string) {
  const src = cloudinarySrc(image.publicId);
  return src ? { src, alt: image.alt || name } : null;
}

function toCard(row: CardRow): ProductCardData {
  return {
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    gender: row.gender,
    categorySlug: row.category.slug,
    isNew: row.isNew,
    onSale: row.onSale,
    image: row.images[0] ? toImage(row.images[0], row.name) : null,
    variants: row.variants.sort(compareVariants).map((v) => ({
      label: v.label,
      price: v.price,
      compareAt: v.compareAt,
      inStock: v.stock > 0,
    })),
  };
}

async function findCards(
  where: Prisma.ProductWhereInput,
): Promise<ProductCardData[]> {
  const rows = await db.product.findMany({
    where: { AND: [visible, where] },
    select: cardSelect,
    orderBy: newestFirst,
  });
  return rows.map(toCard);
}

export async function getCategories() {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  return db.category.findMany({
    select: { slug: true, name: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
}

export async function getCategory(slug: string) {
  return (await getCategories()).find((c) => c.slug === slug) ?? null;
}

/** Categories, each with its newest product photo (null when it has none). */
export async function getCategoryTiles() {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  const categories = await db.category.findMany({
    select: {
      slug: true,
      name: true,
      products: {
        where: { AND: [visible, { images: { some: {} } }] },
        select: { images: cardSelect.images },
        orderBy: newestFirst,
        take: 1,
      },
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  return categories.map(({ slug, name, products }) => {
    const photo = products[0]?.images[0];
    return { slug, name, image: photo ? toImage(photo, name) : null };
  });
}

/** Every visible product, newest first. */
export async function getAllProducts() {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  return findCards({});
}

/** All visible products in a category, newest first. */
export async function getCategoryProducts(categorySlug: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  return findCards({ category: { slug: categorySlug } });
}

/** Every category with its newest 4 visible products, for the home page. */
export async function getHomeShelves() {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  const categories = await db.category.findMany({
    select: {
      slug: true,
      name: true,
      products: {
        where: visible,
        select: cardSelect,
        orderBy: newestFirst,
        take: 4,
      },
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  return categories.map(({ slug, name, products }) => ({
    slug,
    name,
    products: products.map(toCard),
  }));
}

/** Link preview for the home page, with the newest photos. */
export async function getHomeShareImage() {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  const products = await db.product.findMany({
    where: { AND: [visible, { images: { some: {} } }] },
    select: { images: cardSelect.images },
    orderBy: [{ isNew: "desc" }, ...newestFirst],
    take: 4,
  });
  return homeShareImage(products.map((p) => p.images[0].publicId));
}

/**
 * Case-insensitive search on name and brand (C-02). Every word must appear in
 * one of them. Not cached: search terms are too varied to be worth keeping.
 */
export async function searchProducts(query: string) {
  const words = query.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  // Wait for a real request: opening a database connection uses random bytes,
  // which Next.js rejects while prerendering or prefetching.
  await connection();
  return findCards({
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
  });
}

/** Areas we deliver to, cheapest first (C-08). */
export async function getDeliveryZones() {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  return db.deliveryZone.findMany({
    where: { isActive: true },
    select: { id: true, name: true, fee: true },
    orderBy: [{ fee: "asc" }, { name: "asc" }],
  });
}

export async function getLowStockThreshold(): Promise<number> {
  return (await readShopSettings()).lowStockThreshold;
}

/** Contact numbers and pickup address for the shop's pages (A-14). */
export async function getShopSettings() {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  return readShopSettings();
}

export type ProductVariantData = {
  id: string;
  label: string;
  price: number;
  /** Old price, only while the product is on sale. */
  was: number | null;
  status: StockStatus;
  /** Units left, only when stock is low. */
  left: number | null;
};

/** One visible product, or null when it's missing or hidden. */
export async function getProduct(slug: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);

  const [product, lowThreshold] = await Promise.all([
    db.product.findFirst({
      where: { AND: [visible, { slug }] },
      select: {
        slug: true,
        name: true,
        brand: true,
        gender: true,
        description: true,
        isNew: true,
        onSale: true,
        category: { select: { slug: true, name: true } },
        images: {
          select: { publicId: true, alt: true },
          orderBy: { sortOrder: "asc" },
        },
        variants: {
          select: {
            id: true,
            label: true,
            price: true,
            compareAt: true,
            stock: true,
          },
          where: { isActive: true },
        },
      },
    }),
    getLowStockThreshold(),
  ]);
  if (!product) return null;

  const { images, ...rest } = product;
  const variants = product.variants.sort(compareVariants);
  const isFrom = variants.some((v) => v.price > variants[0].price);
  return {
    ...rest,
    images: images
      .map((image) => toImage(image, product.name))
      .filter((image) => image !== null),
    shareImage: images[0]
      ? productShareImage(images[0].publicId, {
          name: product.name,
          price: `${isFrom ? "From " : ""}${formatGHS(variants[0].price)}`,
        })
      : null,
    variants: variants.map((v): ProductVariantData => {
      const status = stockStatus(v.stock, lowThreshold);
      return {
        id: v.id,
        label: v.label,
        price: v.price,
        was: salePriceWas(product.onSale, v.price, v.compareAt),
        status,
        left: status === "low" ? v.stock : null,
      };
    }),
  };
}

/** Slugs of every visible product, newest first (sitemap, prerendering). */
export async function getProductSlugs() {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  return db.product.findMany({
    where: visible,
    select: { slug: true, updatedAt: true },
    orderBy: newestFirst,
  });
}
