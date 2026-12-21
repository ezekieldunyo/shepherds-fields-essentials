/**
 * Seed data: categories, sample products with variants and stock, delivery
 * zones, the first admin user (from env) and default settings.
 *
 * Safe to run more than once: every record is upserted by a stable key
 * (slug, SKU, fixed id, email or setting key).
 *
 * Run: npx prisma db seed   (Prisma 7 does not run it after `migrate reset`)
 */
import { PrismaNeon } from "@prisma/adapter-neon";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { PrismaClient } from "../src/generated/prisma/client";
import { toPesewas } from "../src/lib/money";
import { normalizeGhanaPhone } from "../src/lib/phone";
import { SETTING_KEYS } from "../src/lib/settings";
import { site } from "../src/lib/site";

const env = z
  .object({
    DATABASE_URL: z.string().min(1, "DATABASE_URL is not set"),
    ADMIN_SEED_EMAIL: z.email("ADMIN_SEED_EMAIL must be an email address"),
    ADMIN_SEED_PASSWORD: z
      .string()
      .min(10, "ADMIN_SEED_PASSWORD must be at least 10 characters"),
  })
  .parse(process.env);

const db = new PrismaClient({
  adapter: new PrismaNeon({ connectionString: env.DATABASE_URL }),
});

const categories = [
  { slug: "perfumes", name: "Perfumes" },
  { slug: "body-splash", name: "Body Splash" },
  { slug: "shower-gels", name: "Shower Gels" },
  { slug: "ladies-bags", name: "Ladies' Bags" },
  { slug: "sneakers", name: "Sneakers" },
] as const;

type CategorySlug = (typeof categories)[number]["slug"];

type SeedVariant = {
  label: string;
  price: string; // cedis, converted with toPesewas
  compareAt?: string;
  stock: number;
};

type SeedProduct = {
  slug: string;
  name: string;
  category: CategorySlug;
  brand?: string;
  gender?: "Men" | "Women" | "Unisex";
  description: string;
  isNew?: boolean;
  onSale?: boolean;
  variants: SeedVariant[];
};

const sizes = (from: number, to: number, price: string, stock: number[]) =>
  Array.from({ length: to - from + 1 }, (_, i) => ({
    label: `EU ${from + i}`,
    price,
    stock: stock[i % stock.length],
  }));

// Sample catalogue for development. Names are generic, not designer brands.
const products: SeedProduct[] = [
  {
    slug: "velvet-oud-eau-de-parfum",
    name: "Velvet Oud Eau de Parfum",
    category: "perfumes",
    gender: "Unisex",
    description: "Warm oud and amber with a soft vanilla finish. Long lasting.",
    isNew: true,
    variants: [
      { label: "50ml", price: "180", stock: 6 },
      { label: "100ml", price: "300", stock: 4 },
    ],
  },
  {
    slug: "rose-blush-eau-de-parfum",
    name: "Rose Blush Eau de Parfum",
    category: "perfumes",
    gender: "Women",
    description: "Fresh rose and peony over a light musk base.",
    onSale: true,
    variants: [
      { label: "50ml", price: "150", compareAt: "190", stock: 5 },
      { label: "100ml", price: "250", compareAt: "320", stock: 2 },
    ],
  },
  {
    slug: "ocean-mist-cologne",
    name: "Ocean Mist Cologne",
    category: "perfumes",
    gender: "Men",
    description: "Clean citrus and sea-salt notes. Great for daytime.",
    variants: [{ label: "100ml", price: "220", stock: 8 }],
  },
  {
    slug: "midnight-amber-perfume-oil",
    name: "Midnight Amber Perfume Oil",
    category: "perfumes",
    gender: "Unisex",
    description:
      "Concentrated perfume oil in a roll-on bottle. A little goes a long way.",
    variants: [
      { label: "12ml", price: "60", stock: 15 },
      { label: "30ml", price: "120", stock: 0 },
    ],
  },
  {
    slug: "vanilla-dream-body-splash",
    name: "Vanilla Dream Body Splash",
    category: "body-splash",
    gender: "Women",
    description: "Sweet vanilla and caramel body mist for everyday wear.",
    isNew: true,
    variants: [{ label: "250ml", price: "75", stock: 12 }],
  },
  {
    slug: "coconut-breeze-body-splash",
    name: "Coconut Breeze Body Splash",
    category: "body-splash",
    gender: "Unisex",
    description: "Light coconut and lime. Refreshing after a bath.",
    onSale: true,
    variants: [{ label: "250ml", price: "60", compareAt: "80", stock: 9 }],
  },
  {
    slug: "berry-kiss-body-splash",
    name: "Berry Kiss Body Splash",
    category: "body-splash",
    gender: "Women",
    description: "Juicy mixed berries with a hint of musk.",
    variants: [{ label: "250ml", price: "70", stock: 3 }],
  },
  {
    slug: "shea-honey-shower-gel",
    name: "Shea & Honey Shower Gel",
    category: "shower-gels",
    gender: "Unisex",
    description: "Creamy shower gel with shea butter. Gentle on dry skin.",
    variants: [
      { label: "500ml", price: "45", stock: 20 },
      { label: "1L", price: "80", stock: 7 },
    ],
  },
  {
    slug: "cocoa-butter-shower-gel",
    name: "Cocoa Butter Shower Gel",
    category: "shower-gels",
    gender: "Unisex",
    description: "Rich lather with cocoa butter and a warm chocolate scent.",
    isNew: true,
    variants: [{ label: "500ml", price: "50", stock: 10 }],
  },
  {
    slug: "fresh-mint-shower-gel",
    name: "Fresh Mint Shower Gel",
    category: "shower-gels",
    gender: "Men",
    description: "Cooling mint and eucalyptus. Wakes you up in the morning.",
    onSale: true,
    variants: [{ label: "500ml", price: "40", compareAt: "55", stock: 1 }],
  },
  {
    slug: "classic-leather-tote",
    name: "Classic Leather Tote",
    category: "ladies-bags",
    gender: "Women",
    description:
      "Roomy faux-leather tote with an inner zip pocket. Fits a laptop.",
    variants: [
      { label: "Black", price: "280", stock: 4 },
      { label: "Brown", price: "280", stock: 3 },
      { label: "Wine", price: "280", stock: 0 },
    ],
  },
  {
    slug: "mini-crossbody-bag",
    name: "Mini Crossbody Bag",
    category: "ladies-bags",
    gender: "Women",
    description:
      "Small crossbody with an adjustable strap. Holds a phone, keys and cards.",
    isNew: true,
    variants: [
      { label: "Pink", price: "180", stock: 6 },
      { label: "White", price: "180", stock: 5 },
    ],
  },
  {
    slug: "evening-clutch",
    name: "Evening Clutch",
    category: "ladies-bags",
    gender: "Women",
    description:
      "Sparkly clutch with a detachable chain. Perfect for weddings and parties.",
    onSale: true,
    variants: [
      { label: "Gold", price: "150", compareAt: "200", stock: 2 },
      { label: "Silver", price: "150", compareAt: "200", stock: 3 },
    ],
  },
  {
    slug: "everyday-canvas-sneakers",
    name: "Everyday Canvas Sneakers",
    category: "sneakers",
    gender: "Unisex",
    description: "Lightweight canvas sneakers with a cushioned sole.",
    variants: sizes(38, 45, "350", [2, 3, 4, 0]),
  },
  {
    slug: "street-runner-sneakers",
    name: "Street Runner Sneakers",
    category: "sneakers",
    gender: "Unisex",
    description:
      "Breathable mesh runners with a chunky sole. Comfortable all day.",
    isNew: true,
    onSale: true,
    variants: sizes(39, 44, "420", [3, 1, 5]).map((v) => ({
      ...v,
      compareAt: "500",
    })),
  },
];

const deliveryZones = [
  { id: "zone-kasoa-central", name: "Kasoa Central", fee: "15" },
  {
    id: "zone-greater-kasoa",
    name: "Greater Kasoa (Millennium City, Buduburam)",
    fee: "25",
  },
  { id: "zone-accra", name: "Accra (Weija, Kaneshie, Circle)", fee: "40" },
  { id: "zone-rest-of-ghana", name: "Rest of Ghana (bus courier)", fee: "60" },
] as const;

function e164(phone: string): string {
  const normalized = normalizeGhanaPhone(phone);
  if (!normalized) throw new Error(`Invalid shop phone in seed data: ${phone}`);
  return normalized;
}

function skuFor(productSlug: string, label: string): string {
  return `${productSlug}-${label}`.toUpperCase().replace(/[^A-Z0-9]+/g, "-");
}

async function main() {
  const categoryIds = new Map<CategorySlug, string>();
  for (const [sortOrder, c] of categories.entries()) {
    const row = await db.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, sortOrder },
      create: { slug: c.slug, name: c.name, sortOrder },
    });
    categoryIds.set(c.slug, row.id);
  }

  for (const p of products) {
    const data = {
      name: p.name,
      brand: p.brand ?? null,
      gender: p.gender ?? null,
      description: p.description,
      isNew: p.isNew ?? false,
      onSale: p.onSale ?? false,
      categoryId: categoryIds.get(p.category)!,
    };
    const product = await db.product.upsert({
      where: { slug: p.slug },
      update: data,
      create: { slug: p.slug, ...data },
    });

    for (const v of p.variants) {
      const sku = skuFor(p.slug, v.label);
      const variant = {
        label: v.label,
        price: toPesewas(v.price),
        compareAt: v.compareAt ? toPesewas(v.compareAt) : null,
        stock: v.stock,
      };
      const existing = await db.productVariant.findUnique({ where: { sku } });
      if (existing) {
        await db.productVariant.update({ where: { sku }, data: variant });
      } else {
        // New variant: record the opening stock as a movement so the
        // StockMovement history adds up to the current stock.
        await db.productVariant.create({
          data: {
            ...variant,
            sku,
            productId: product.id,
            stockMoves:
              v.stock > 0
                ? {
                    create: {
                      change: v.stock,
                      reason: "RESTOCK",
                      note: "Opening stock (seed)",
                    },
                  }
                : undefined,
          },
        });
      }
    }
  }

  for (const z of deliveryZones) {
    await db.deliveryZone.upsert({
      where: { id: z.id },
      update: { name: z.name, fee: toPesewas(z.fee) },
      create: { id: z.id, name: z.name, fee: toPesewas(z.fee) },
    });
  }

  // Only the first admin. Running the seed again must not undo an email or
  // password changed on the Account page. More admins: npm run admin:create
  if ((await db.adminUser.count()) === 0) {
    await db.adminUser.create({
      data: {
        email: env.ADMIN_SEED_EMAIL.toLowerCase(),
        name: "Shop Owner",
        passwordHash: await bcrypt.hash(env.ADMIN_SEED_PASSWORD, 12),
        role: "OWNER",
      },
    });
  }

  const settings: Record<string, string> = {
    [SETTING_KEYS.shopPhones]: JSON.stringify(
      site.phones.map((p) => e164(p.e164)),
    ),
    [SETTING_KEYS.whatsappNumber]: e164(
      process.env.SHOP_WHATSAPP_NUMBER || site.whatsapp.e164,
    ),
    [SETTING_KEYS.pickupAddress]: site.location,
    [SETTING_KEYS.lowStockThreshold]: "3",
  };
  for (const [key, value] of Object.entries(settings)) {
    // Don't overwrite values the owner has already changed.
    await db.setting.upsert({
      where: { key },
      update: {},
      create: { key, value },
    });
  }

  const counts = {
    categories: await db.category.count(),
    products: await db.product.count(),
    variants: await db.productVariant.count(),
    deliveryZones: await db.deliveryZone.count(),
    adminUsers: await db.adminUser.count(),
    settings: await db.setting.count(),
  };
  console.log("Seed complete:", counts);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
