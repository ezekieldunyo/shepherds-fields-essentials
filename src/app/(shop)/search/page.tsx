import type { Metadata } from "next";
import { Suspense } from "react";
import { CategoryTiles } from "@/components/shop/CategoryTiles";
import {
  PagedProductGrid,
  ProductGridSkeleton,
} from "@/components/shop/ProductGrid";
import { SearchForm } from "@/components/shop/SearchForm";
import { EmptyState } from "@/components/ui/EmptyState";
import { getCategories, searchProducts } from "@/lib/catalog";
import { parseSearchParams } from "@/lib/validation/listing";

export const metadata: Metadata = {
  title: "Search",
  description: "Search our perfumes, body care, bags and sneakers.",
  robots: { index: false, follow: true },
};

type Props = Pick<PageProps<"/search">, "searchParams">;

async function Results({ searchParams }: Props) {
  const rawParams = await searchParams;
  const { q, show } = parseSearchParams(rawParams);

  if (!q) {
    return (
      <>
        <SearchForm />
        <h2 className="font-semibold text-brand">Or browse a category</h2>
        <CategoryTiles categories={await getCategories()} />
      </>
    );
  }

  const products = await searchProducts(q);
  return (
    <>
      <SearchForm query={q} />
      <p role="status" className="text-sm text-gray-700">
        {products.length} {products.length === 1 ? "result" : "results"} for
        &ldquo;{q}&rdquo;
      </p>
      {products.length > 0 ? (
        <section>
          <h2 className="sr-only">Products</h2>
          <PagedProductGrid
            products={products}
            show={show}
            path="/search"
            params={rawParams}
          />
        </section>
      ) : (
        <>
          <EmptyState
            title="No products found"
            message="Check the spelling, try a shorter word, or browse a category below."
          />
          <CategoryTiles categories={await getCategories()} />
        </>
      )}
    </>
  );
}

export default function SearchPage({ searchParams }: Props) {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-brand">Search</h1>
      <Suspense
        fallback={
          <>
            <SearchForm />
            <ProductGridSkeleton count={4} />
          </>
        }
      >
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
