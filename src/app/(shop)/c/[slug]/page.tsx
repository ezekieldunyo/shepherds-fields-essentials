import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PackageIcon } from "@/components/shop/icons";
import { ProductGridSkeleton } from "@/components/shop/ProductGrid";
import { ProductListing } from "@/components/shop/ProductListing";
import { EmptyState } from "@/components/ui/EmptyState";
import { brandButton } from "@/components/ui/styles";
import { getCategories, getCategory, getCategoryProducts } from "@/lib/catalog";
import { filterOptions } from "@/lib/listing";
import { site } from "@/lib/site";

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

  if (products.length === 0) {
    return (
      <EmptyState
        icon={<PackageIcon />}
        title="New stock is on the way"
        message="We don't have anything here today. Please check again soon, or look at our other items."
      >
        <Link href="/shop" className={brandButton}>
          See all products
        </Link>
      </EmptyState>
    );
  }

  return (
    <ProductListing
      products={products}
      path={`/c/${slug}`}
      params={rawParams}
      options={filterOptions(products, slug)}
    />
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
