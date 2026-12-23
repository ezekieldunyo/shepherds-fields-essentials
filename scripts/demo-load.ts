/**
 * Fills the demo database. Run it through scripts/demo.ts, which makes sure
 * DATABASE_URL is the demo database and not the one in .env.
 */
import { moveOrder, recordCash } from "../src/lib/admin-orders";
import { ghanaDayStart } from "../src/lib/dates";
import { db } from "../src/lib/db";
import { toPesewas } from "../src/lib/money";
import { createOrder } from "../src/lib/orders";
import { takeStock } from "../src/lib/stock";
import { orderSchema } from "../src/lib/validation/checkout";
import { orders, products, zones } from "./demo-catalog";

const LONG = { maxWait: 10_000, timeout: 30_000 };

/** The sample products and areas from prisma/seed.ts, which this replaces. */
const SAMPLE_PRODUCTS = [
  "velvet-oud-eau-de-parfum",
  "rose-blush-eau-de-parfum",
  "ocean-mist-cologne",
  "midnight-amber-perfume-oil",
  "vanilla-dream-body-splash",
  "coconut-breeze-body-splash",
  "berry-kiss-body-splash",
  "shea-honey-shower-gel",
  "cocoa-butter-shower-gel",
  "fresh-mint-shower-gel",
  "classic-leather-tote",
  "mini-crossbody-bag",
  "evening-clutch",
  "everyday-canvas-sneakers",
  "street-runner-sneakers",
];
const SAMPLE_ZONES = [
  "zone-kasoa-central",
  "zone-greater-kasoa",
  "zone-accra",
  "zone-rest-of-ghana",
];

const CATEGORIES = [
  ["perfumes", "Perfumes"],
  ["body-splash", "Body Splash"],
  ["shower-gels", "Shower Gels"],
  ["ladies-bags", "Ladies' Bags"],
  ["sneakers", "Sneakers"],
] as const;

const skuFor = (slug: string, label: string) =>
  `${slug}-${label}`.toUpperCase().replace(/[^A-Z0-9]+/g, "-");

/** Deletes the sample catalog. What an order still needs is only hidden. */
async function removeSamples() {
  const samples = await db.product.findMany({
    where: { slug: { in: SAMPLE_PRODUCTS } },
    select: {
      id: true,
      variants: {
        select: { id: true, _count: { select: { orderItems: true } } },
      },
    },
  });
  for (const { id, variants } of samples) {
    if (variants.some((v) => v._count.orderItems > 0)) {
      await db.product.update({ where: { id }, data: { isActive: false } });
      continue;
    }
    await db.$transaction([
      db.stockMovement.deleteMany({
        where: { variantId: { in: variants.map((v) => v.id) } },
      }),
      db.product.delete({ where: { id } }),
    ]);
  }
  await db.deliveryZone.deleteMany({
    where: { id: { in: SAMPLE_ZONES }, orders: { none: {} } },
  });
  await db.deliveryZone.updateMany({
    where: { id: { in: SAMPLE_ZONES } },
    data: { isActive: false },
  });
}

/** Adds what's missing and refreshes the text and prices; keeps stock. */
export async function loadCatalog() {
  await removeSamples();

  const categoryIds = new Map<string, string>();
  for (const [sortOrder, [slug, name]] of CATEGORIES.entries()) {
    const { id } = await db.category.upsert({
      where: { slug },
      update: { name, sortOrder },
      create: { slug, name, sortOrder },
    });
    categoryIds.set(slug, id);
  }

  for (const { slug, category, variants, ...details } of products) {
    const data = {
      ...details,
      isNew: details.isNew ?? false,
      onSale: details.onSale ?? false,
      categoryId: categoryIds.get(category)!,
    };
    const product = await db.product.upsert({
      where: { slug },
      update: data,
      create: { slug, ...data },
    });
    for (const { label, price, compareAt, stock } of variants) {
      const sku = skuFor(slug, label);
      const variant = {
        label,
        price: toPesewas(price),
        compareAt: compareAt ? toPesewas(compareAt) : null,
      };
      await db.productVariant.upsert({
        where: { sku },
        update: variant,
        create: {
          ...variant,
          sku,
          stock,
          productId: product.id,
          stockMoves:
            stock > 0
              ? {
                  create: {
                    change: stock,
                    reason: "RESTOCK",
                    note: "Opening stock (demo)",
                  },
                }
              : undefined,
        },
      });
    }
  }

  for (const { id, name, fee } of zones) {
    const data = { name, fee: toPesewas(fee) };
    await db.deliveryZone.upsert({
      where: { id },
      update: data,
      create: { id, ...data },
    });
  }
}

/** Removes a demo order from an earlier run and puts its stock back. */
async function removeOrder(id: string) {
  await db.$transaction(async (tx) => {
    const moves = await tx.stockMovement.findMany({ where: { orderId: id } });
    for (const { variantId, change } of moves) {
      await tx.productVariant.update({
        where: { id: variantId },
        data: { stock: { increment: -change } },
      });
    }
    await tx.stockMovement.deleteMany({ where: { orderId: id } });
    await tx.payment.deleteMany({ where: { orderId: id } });
    await tx.order.deleteMany({ where: { id } });
  }, LONG);
}

/**
 * Marks an order as paid online. The real way needs Paystack to confirm the
 * money, so this is only for a made-up order.
 */
async function pretendPaidOnline(id: string) {
  await db.$transaction(async (tx) => {
    const order = await tx.order.findUniqueOrThrow({
      where: { id },
      include: { items: true },
    });
    const short = await takeStock(tx, id, order.items);
    if (short.length > 0) throw new Error(`Not enough stock for ${id}`);
    await tx.payment.create({
      data: {
        orderId: id,
        method: "PAYSTACK",
        reference: `DEMO-${order.orderNumber}`,
        amount: order.total,
        status: "PAID",
        channel: "mobile_money",
      },
    });
    await tx.order.update({
      where: { id },
      data: { status: "CONFIRMED", paymentStatus: "PAID" },
    });
  }, LONG);
}

function check(problem: string | null) {
  if (problem) throw new Error(problem);
}

/** Makes the test orders, dated today and yesterday. Replaces earlier ones. */
export async function loadOrders(now = new Date()) {
  for (const { checkoutId } of orders) await removeOrder(checkoutId);

  for (const order of orders) {
    const id = order.checkoutId;
    const lines = await Promise.all(
      order.items.map(async ({ slug, label, quantity }) => {
        const variant = await db.productVariant.findUniqueOrThrow({
          where: { sku: skuFor(slug, label) },
        });
        return { variantId: variant.id, quantity };
      }),
    );
    // The same path a customer's order takes, so the totals are real.
    const result = await createOrder(
      orderSchema.parse({
        checkoutId: id,
        lines,
        fulfillment: order.zoneId ? "DELIVERY" : "PICKUP",
        zoneId: order.zoneId,
        address: order.address,
        notes: order.notes,
        name: order.name,
        phone: order.phone,
        paymentMethod: order.paymentMethod,
        marketingOptIn: false,
      }),
    );
    if (!result.ok) throw new Error(`${order.name}: ${result.reason} problem`);

    if (order.paymentMethod === "PAYSTACK") {
      await pretendPaidOnline(id);
    } else if (order.endsAs !== "PENDING") {
      check(await moveOrder(id, "CONFIRMED"));
      if (order.endsAs === "COMPLETED") {
        check(await moveOrder(id, "OUT_FOR_DELIVERY"));
        check(await recordCash(id));
        check(await moveOrder(id, "COMPLETED"));
      } else if (order.endsAs === "READY_FOR_PICKUP") {
        check(await moveOrder(id, "READY_FOR_PICKUP"));
      }
    }

    const createdAt = order.daysAgo
      ? new Date(now.getTime() - order.daysAgo * 24 * 60 * 60 * 1000)
      : new Date(
          Math.max(
            now.getTime() - order.hoursAgo * 60 * 60 * 1000,
            ghanaDayStart(now).getTime(),
          ),
        );
    await db.$transaction([
      db.order.update({ where: { id }, data: { createdAt } }),
      db.payment.updateMany({ where: { orderId: id }, data: { createdAt } }),
      db.stockMovement.updateMany({
        where: { orderId: id },
        data: { createdAt },
      }),
    ]);
    console.log(`${result.orderNumber}: ${order.name}, ${order.endsAs}`);
  }
}

export async function printCounts() {
  console.log({
    products: await db.product.count({ where: { isActive: true } }),
    productsWithoutPhoto: await db.product.count({
      where: { isActive: true, images: { none: {} } },
    }),
    deliveryAreas: await db.deliveryZone.count({ where: { isActive: true } }),
    orders: await db.order.count(),
    admins: await db.adminUser.count(),
  });
}
