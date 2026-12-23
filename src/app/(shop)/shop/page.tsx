import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PackageIcon } from "@/components/shop/icons";
import { ProductGridSkeleton } from "@/components/shop/ProductGrid";
import { ProductListing } from "@/components/shop/ProductListing";
import { EmptyState } from "@/components/ui/EmptyState";
import { brandButton } from "@/components/ui/styles";
import { getAllProducts } from "@/lib/catalog";
import { filterOptions } from "@/lib/listing";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "All products",
  description: `See everything at ${site.name} in Kasoa: perfumes, body splash, shower gels, ladies' bags and sneakers.`,
  alternates: { canonical: "/shop" },
};

type Props = Pick<PageProps<"/shop">, "searchParams">;

async function Results({ searchParams }: Props) {
  const [products, params] = await Promise.all([
    getAllProducts(),
    searchParams,
  ]);
  if (products.length === 0) {
    return (
      <EmptyState
        icon={<PackageIcon />}
        title="New stock is on the way"
        message="We don't have anything to show today. Send us a message and we'll tell you what's coming."
      >
        <Link href="/about" className={brandButton}>
          Contact us
        </Link>
      </EmptyState>
    );
  }
  return (
    <ProductListing
      products={products}
      path="/shop"
      params={params}
      options={filterOptions(products, "")}
    />
  );
}

export default function ShopPage({ searchParams }: Props) {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-brand">All products</h1>
      <Suspense fallback={<ProductGridSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
