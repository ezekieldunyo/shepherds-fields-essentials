/**
 * Uploads real product photos to Cloudinary and attaches them to products.
 * See README → "Product photos".
 *
 *   product-photos/<product-slug>/1.jpg, 2.jpg, …
 *
 * Run: npm run photos:sync
 *
 * A product's photos are replaced by what's in its folder, in file-name order.
 * Products without a folder are left alone. Safe to run more than once.
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PrismaNeon } from "@prisma/adapter-neon";
import { z } from "zod";
import { PrismaClient } from "../src/generated/prisma/client";

const PHOTOS_DIR = "product-photos";
const PHOTO_FILE = /\.(jpe?g|png|webp|heic)$/i;

if (existsSync(".env")) process.loadEnvFile(".env");

const env = z
  .object({
    DATABASE_URL: z.string().min(1, "DATABASE_URL is not set"),
    CLOUDINARY_CLOUD_NAME: z
      .string()
      .min(1, "CLOUDINARY_CLOUD_NAME is not set"),
    CLOUDINARY_API_KEY: z.string().min(1, "CLOUDINARY_API_KEY is not set"),
    CLOUDINARY_API_SECRET: z
      .string()
      .min(1, "CLOUDINARY_API_SECRET is not set"),
  })
  .parse(process.env);

const uploadResponse = z.object({ public_id: z.string() });

/** Uploads one photo and returns its Cloudinary public id. */
async function upload(file: string, slug: string): Promise<string> {
  const bytes = await readFile(file);
  // Named after its content: a changed photo gets a new URL, so phones never
  // show an old cached copy.
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
  const params: Record<string, string> = {
    public_id: `products/${slug}/${hash}`,
    timestamp: String(Math.floor(Date.now() / 1000)),
    // Phone photos are huge; keep a sensible master copy.
    transformation: "c_limit,w_2000,h_2000",
  };
  // Cloudinary signature: sorted params + secret, SHA-1.
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  const signature = createHash("sha1")
    .update(toSign + env.CLOUDINARY_API_SECRET)
    .digest("hex");

  const form = new FormData();
  for (const [key, value] of Object.entries(params)) form.set(key, value);
  form.set("api_key", env.CLOUDINARY_API_KEY);
  form.set("signature", signature);
  form.set("file", new Blob([bytes]), path.basename(file));

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload`,
    { method: "POST", body: form },
  );
  if (!response.ok) {
    throw new Error(
      `Cloudinary refused ${file} (${response.status}): ${await response.text()}`,
    );
  }
  return uploadResponse.parse(await response.json()).public_id;
}

async function main(db: PrismaClient) {
  if (!existsSync(PHOTOS_DIR)) {
    throw new Error(
      `No "${PHOTOS_DIR}" folder. Create ${PHOTOS_DIR}/<product-slug>/ and put the photos in it.`,
    );
  }
  const entries = await readdir(PHOTOS_DIR, { withFileTypes: true });
  for (const { name: slug } of entries.filter((e) => e.isDirectory())) {
    const product = await db.product.findUnique({ where: { slug } });
    if (!product) {
      console.warn(`Skipped ${slug}: no product has this slug.`);
      process.exitCode = 1;
      continue;
    }
    const files = (await readdir(path.join(PHOTOS_DIR, slug)))
      .filter((file) => PHOTO_FILE.test(file))
      .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
    if (files.length === 0) {
      console.warn(`Skipped ${slug}: no photos in its folder.`);
      continue;
    }

    const publicIds = new Set<string>();
    for (const file of files) {
      publicIds.add(await upload(path.join(PHOTOS_DIR, slug, file), slug));
    }
    // Only touch the database once every upload has worked.
    await db.$transaction([
      db.productImage.deleteMany({ where: { productId: product.id } }),
      db.productImage.createMany({
        data: [...publicIds].map((publicId, sortOrder) => ({
          productId: product.id,
          publicId,
          alt: product.name,
          sortOrder,
        })),
      }),
    ]);
    console.log(`${slug}: ${publicIds.size} photo(s)`);
  }
}

const db = new PrismaClient({
  adapter: new PrismaNeon({ connectionString: env.DATABASE_URL }),
});

main(db)
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
