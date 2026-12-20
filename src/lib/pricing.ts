/**
 * Works out what a cart costs. Server-only, and the only place totals are
 * calculated: the client sends variant ids and quantities, never prices.
 *
 * `loadQuote` reads the current data; `priceCart` does the sums.
 */
import type { Prisma } from "@/generated/prisma/client";
import { MAX_QUANTITY, type CartLine } from "./cart";
import { cloudinarySrc } from "./cloudinary";
import { salePriceWas } from "./listing";
import { formatGHS } from "./money";

export type QuoteInput = {
  lines: CartLine[];
  fulfillment: "PICKUP" | "DELIVERY";
  zoneId?: string;
  promoCode?: string;
};

/**
 * Why a line can't be bought: hidden or deleted, sold out, or fewer left than
 * the customer wants.
 */
export type LineIssue = "unavailable" | "out" | "short";

export type QuoteLine = {
  variantId: string;
  quantity: number;
  /** Null when the item is no longer sold. */
  product: {
    slug: string;
    name: string;
    label: string;
    categorySlug: string;
    image: { src: string; alt: string } | null;
  } | null;
  unitPrice: number;
  /** Old price, only while the product is on sale. */
  was: number | null;
  lineTotal: number;
  issue: LineIssue | null;
  /** Units left; only given when the customer has reached the limit. */
  left: number | null;
};

export type Quote = {
  lines: QuoteLine[];
  /** True when every line can be bought as it is. */
  canCheckout: boolean;
  /** Only counts lines without an issue. */
  subtotal: number;
  discount: number;
  /** Null when delivery is chosen but there is no valid area yet. */
  deliveryFee: number | null;
  total: number;
  /** The promo code that was applied, if any. */
  promoCode: string | null;
  /** Why the promo code wasn't applied, in words for the customer. */
  promoError: string | null;
};

const variantSelect = {
  id: true,
  label: true,
  price: true,
  compareAt: true,
  stock: true,
  isActive: true,
  product: {
    select: {
      slug: true,
      name: true,
      isActive: true,
      onSale: true,
      category: { select: { slug: true } },
      images: {
        select: { publicId: true, alt: true },
        orderBy: { sortOrder: "asc" },
        take: 1,
      },
    },
  },
} satisfies Prisma.ProductVariantSelect;

export type PricingVariant = Prisma.ProductVariantGetPayload<{
  select: typeof variantSelect;
}>;

export type PricingPromo = {
  id: string;
  code: string;
  type: "PERCENT" | "FIXED";
  value: number;
  minSpend: number;
  maxUses: number | null;
  usedCount: number;
  expiresAt: Date | null;
  isActive: boolean;
};

export type PricingZone = { id: string; fee: number; isActive: boolean };

function priceLine(
  { variantId, quantity }: CartLine,
  variant: PricingVariant | undefined,
): QuoteLine {
  if (!variant || !variant.isActive || !variant.product.isActive) {
    return {
      variantId,
      quantity,
      product: null,
      unitPrice: 0,
      was: null,
      lineTotal: 0,
      issue: "unavailable",
      left: null,
    };
  }
  const { product, price, stock } = variant;
  const image = product.images[0];
  const src = image ? cloudinarySrc(image.publicId) : null;
  return {
    variantId,
    quantity,
    product: {
      slug: product.slug,
      name: product.name,
      label: variant.label,
      categorySlug: product.category.slug,
      image: src ? { src, alt: image.alt || product.name } : null,
    },
    unitPrice: price,
    was: salePriceWas(product.onSale, price, variant.compareAt),
    lineTotal: price * quantity,
    issue: stock <= 0 ? "out" : stock < quantity ? "short" : null,
    left: stock > 0 && stock <= quantity ? stock : null,
  };
}

/** The reason a promo code can't be used, or null when it can. */
export function promoProblem(
  promo: PricingPromo | null,
  subtotal: number,
  now: Date,
): string | null {
  if (!promo || !promo.isActive) return "This promo code isn't valid.";
  if (promo.expiresAt && promo.expiresAt <= now)
    return "This promo code has expired.";
  if (promo.maxUses !== null && promo.usedCount >= promo.maxUses)
    return "This promo code has been fully used.";
  if (subtotal < promo.minSpend)
    return `Spend at least ${formatGHS(promo.minSpend)} on items to use this code.`;
  return null;
}

/**
 * The discount in whole pesewas, rounded down and never more than the
 * subtotal. It doesn't reduce the delivery fee.
 */
export function promoDiscount(
  promo: Pick<PricingPromo, "type" | "value">,
  subtotal: number,
): number {
  const amount =
    promo.type === "PERCENT"
      ? Math.floor((subtotal * promo.value) / 100)
      : promo.value;
  return Math.min(Math.max(amount, 0), subtotal);
}

export function priceCart({
  lines,
  variants,
  fulfillment,
  zone,
  promoCode,
  promo,
  now,
}: {
  lines: CartLine[];
  variants: PricingVariant[];
  fulfillment: QuoteInput["fulfillment"];
  zone: PricingZone | null;
  /** What the customer typed, if anything. */
  promoCode?: string;
  promo: PricingPromo | null;
  now: Date;
}): Quote {
  const byId = new Map(variants.map((v) => [v.id, v]));
  const quoted = lines.map((line) => priceLine(line, byId.get(line.variantId)));

  const subtotal = quoted
    .filter((l) => l.issue === null)
    .reduce((sum, l) => sum + l.lineTotal, 0);

  const promoError = promoCode ? promoProblem(promo, subtotal, now) : null;
  const applied = promoCode && !promoError ? promo : null;
  const discount = applied ? promoDiscount(applied, subtotal) : 0;

  const deliveryFee =
    fulfillment === "PICKUP" ? 0 : zone?.isActive ? zone.fee : null;

  return {
    lines: quoted,
    canCheckout: quoted.length > 0 && quoted.every((l) => l.issue === null),
    subtotal,
    discount,
    deliveryFee,
    total: subtotal - discount + (deliveryFee ?? 0),
    promoCode: applied?.code ?? null,
    promoError,
  };
}

/** The same item twice in one request counts as one line. */
export function mergeLines(lines: CartLine[]): CartLine[] {
  const totals = new Map<string, number>();
  for (const { variantId, quantity } of lines) {
    totals.set(variantId, (totals.get(variantId) ?? 0) + quantity);
  }
  return [...totals].map(([variantId, quantity]) => ({
    variantId,
    quantity: Math.min(quantity, MAX_QUANTITY),
  }));
}

/**
 * Prices a cart from the database as it is now (never from the page cache).
 */
export async function loadQuote(
  client: Prisma.TransactionClient,
  input: QuoteInput,
  now = new Date(),
) {
  const lines = mergeLines(input.lines);
  const promoCode = input.promoCode?.trim().toUpperCase() || undefined;
  const zoneId = input.fulfillment === "DELIVERY" ? input.zoneId : undefined;

  const [variants, zone, promo] = await Promise.all([
    client.productVariant.findMany({
      where: { id: { in: lines.map((l) => l.variantId) } },
      select: variantSelect,
    }),
    zoneId ? client.deliveryZone.findUnique({ where: { id: zoneId } }) : null,
    promoCode
      ? client.promoCode.findUnique({ where: { code: promoCode } })
      : null,
  ]);

  const quote = priceCart({
    lines,
    variants,
    fulfillment: input.fulfillment,
    zone,
    promoCode,
    promo,
    now,
  });
  return { quote, promoCodeId: quote.promoCode ? (promo?.id ?? null) : null };
}
