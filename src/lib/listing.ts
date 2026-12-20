import type { ListingFilters } from "./validation/listing";

/** Everything a product card and the category filters need. */
export type ProductCardData = {
  slug: string;
  name: string;
  brand: string | null;
  gender: string | null;
  categorySlug: string;
  isNew: boolean;
  onSale: boolean;
  image: { src: string; alt: string } | null;
  /** Active variants, cheapest first. Never empty. */
  variants: {
    label: string;
    price: number;
    compareAt: number | null;
    inStock: boolean;
  }[];
};

type Sortable = { label: string; price: number };

/** Cheapest first, then by label so "EU 9" comes before "EU 10". */
export function compareVariants(a: Sortable, b: Sortable): number {
  return (
    a.price - b.price || a.label.localeCompare(b.label, "en", { numeric: true })
  );
}

/** The old price, only when the product is on sale and it really was higher. */
export function salePriceWas(
  onSale: boolean,
  price: number,
  compareAt: number | null,
): number | null {
  return onSale && compareAt !== null && compareAt > price ? compareAt : null;
}

/** What to show on a card: the lowest price, and whether others cost more. */
export function cardPrice(product: ProductCardData) {
  const cheapest = product.variants[0];
  return {
    price: cheapest.price,
    was: salePriceWas(product.onSale, cheapest.price, cheapest.compareAt),
    isFrom: product.variants.some((v) => v.price > cheapest.price),
  };
}

/**
 * Filters and sorts a category's products (C-03). Price, size and stock must
 * match on the same variant: "EU 42, in stock" shouldn't return a sneaker
 * that only has EU 40 left. Products must arrive newest first.
 */
export function applyListing(
  products: ProductCardData[],
  filters: Omit<ListingFilters, "show">,
): ProductCardData[] {
  const { min, max, stock, gender, size, sort } = filters;
  const matches = products.filter(
    (p) =>
      (!gender || p.gender === gender) &&
      p.variants.some(
        (v) =>
          (min === undefined || v.price >= min) &&
          (max === undefined || v.price <= max) &&
          (!size || v.label === size) &&
          (!stock || v.inStock),
      ),
  );
  if (sort === "newest") return matches;
  const direction = sort === "price-asc" ? 1 : -1;
  return matches.sort(
    (a, b) => direction * (cardPrice(a).price - cardPrice(b).price),
  );
}

/** Genders and (for sneakers) sizes present, so filters never lead nowhere. */
export function filterOptions(
  products: ProductCardData[],
  categorySlug: string,
) {
  const genders = new Set(products.map((p) => p.gender));
  const sizes =
    categorySlug === "sneakers"
      ? new Set(products.flatMap((p) => p.variants.map((v) => v.label)))
      : new Set<string>();
  return {
    genders: [...genders].filter((g) => g !== null).sort(),
    sizes: [...sizes].sort((a, b) =>
      a.localeCompare(b, "en", { numeric: true }),
    ),
  };
}
