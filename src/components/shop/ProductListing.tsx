import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { brandButton } from "@/components/ui/styles";
import { applyListing, type ProductCardData } from "@/lib/listing";
import {
  parseListingParams,
  type SearchParams,
} from "@/lib/validation/listing";
import { SearchIcon } from "./icons";
import { ListingControls } from "./ListingControls";
import { PagedProductGrid } from "./ProductGrid";

/** Products with sorting and filters, on /shop and the category pages. */
export function ProductListing({
  products,
  path,
  params,
  options,
}: {
  products: ProductCardData[];
  path: string;
  params: SearchParams;
  options: { genders: string[]; sizes: string[] };
}) {
  const filters = parseListingParams(params);
  const results = applyListing(products, filters);

  return (
    <div className="space-y-4">
      <ListingControls path={path} filters={filters} options={options} />
      <p role="status" className="text-sm text-gray-700">
        {results.length} {results.length === 1 ? "product" : "products"}
      </p>
      {results.length > 0 ? (
        <section>
          <h2 className="sr-only">Products</h2>
          <PagedProductGrid
            products={results}
            show={filters.show}
            path={path}
            params={params}
          />
        </section>
      ) : (
        <EmptyState
          icon={<SearchIcon />}
          title="Nothing matches your choices"
          message="Try a different price or size, or clear the filters to see everything."
        >
          <Link href={path} className={brandButton}>
            Clear filters
          </Link>
        </EmptyState>
      )}
    </div>
  );
}
