import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ListingControls } from "@/components/shop/ListingControls";
import {
  PagedProductGrid,
  ProductGridSkeleton,
} from "@/components/shop/ProductGrid";
import { EmptyState } from "@/components/ui/EmptyState";
import { brandButton } from "@/components/ui/styles";
import { getCategories, getCategory, getCategoryProducts } from "@/lib/catalog";
import { applyListing, filterOptions } from "@/lib/listing";
import { site } from "@/lib/site";
import { parseListingParams } from "@/lib/validation/listing";

type Props = PageProps<"/c/[slug]">;

export async function generateStaticParams() {
  const categories = await getCategories();
  // Next.js needs at least one value; an unknown slug renders as not found.
  return categories.length > 0
    ? categories.map(({ slug }) => ({ slug }))
    : [{ slug: "none" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = await getCategory((await params).slug);
  if (!category) return { title: "Page not found" };
  return {
    title: category.name,
    description: `Shop ${category.name.toLowerCase()} at ${site.name} in Kasoa. ${site.tagline}. Pickup or delivery.`,
    // Filtered and sorted versions all count as this one page.
    alternates: { canonical: `/c/${category.slug}` },
  };
}

async function CategoryTitle({ params }: Pick<Props, "params">) {
  const category = await getCategory((await params).slug);
  if (!category) notFound();
  return <h1 className="text-2xl font-bold text-brand">{category.name}</h1>;
}

async function CategoryResults({ params, searchParams }: Props) {
  const [{ slug }, rawParams] = await Promise.all([params, searchParams]);
  const products = await getCategoryProducts(slug);
  const path = `/c/${slug}`;

  if (products.length === 0) {
    return (
      <EmptyState
        title="Nothing here yet"
        message="We're adding products to this category. Please check back soon."
      >
        <Link href="/" className={brandButton}>
          See other categories
        </Link>
      </EmptyState>
    );
  }

  const filters = parseListingParams(rawParams);
  const results = applyListing(products, filters);

  return (
    <div className="space-y-4">
      <ListingControls
        path={path}
        filters={filters}
        options={filterOptions(products, slug)}
      />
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
            params={rawParams}
          />
        </section>
      ) : (
        <EmptyState
          title="No products match"
          message="Try a wider price range or remove a filter."
        >
          <Link href={path} className={brandButton}>
            Clear filters
          </Link>
        </EmptyState>
      )}
    </div>
  );
}

export default function CategoryPage({ params, searchParams }: Props) {
  return (
    <div className="space-y-4">
      <Suspense fallback={<div className="h-8 w-40 rounded bg-brand-light" />}>
        <CategoryTitle params={params} />
      </Suspense>
      <Suspense fallback={<ProductGridSkeleton />}>
        <CategoryResults params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
