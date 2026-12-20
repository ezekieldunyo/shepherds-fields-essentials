import Link from "next/link";
import { outlineButton } from "@/components/ui/styles";
import type { ProductCardData } from "@/lib/listing";
import { PAGE_SIZE, type SearchParams } from "@/lib/validation/listing";
import { ProductCard } from "./ProductCard";

const gridClass =
  "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4";

export function ProductGrid({ products }: { products: ProductCardData[] }) {
  return (
    <ul className={gridClass}>
      {products.map((product) => (
        <li key={product.slug}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}

/** Grid that shows `show` products, with a link to load the next batch. */
export function PagedProductGrid({
  products,
  show,
  path,
  params,
}: {
  products: ProductCardData[];
  show: number;
  path: string;
  params: SearchParams;
}) {
  const next = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (first) next.set(key, first);
  }
  next.set("show", String(show + PAGE_SIZE));

  return (
    <>
      <ProductGrid products={products.slice(0, show)} />
      {products.length > show && (
        <div className="mt-6 text-center">
          <Link
            href={`${path}?${next}`}
            scroll={false}
            className={outlineButton}
          >
            Show more products
          </Link>
        </div>
      )}
    </>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div role="status" aria-label="Loading products" className={gridClass}>
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="overflow-hidden rounded-2xl bg-white shadow-sm motion-safe:animate-pulse"
        >
          <div className="aspect-square bg-brand-light" />
          <div className="space-y-2 p-3">
            <div className="h-4 rounded bg-gray-200" />
            <div className="h-4 w-1/2 rounded bg-gray-200" />
          </div>
        </div>
      ))}
    </div>
  );
}
