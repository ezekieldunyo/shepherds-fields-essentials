import type { Metadata, ResolvingMetadata } from "next";
import Link from "next/link";
import { CategoryTiles } from "@/components/shop/CategoryTiles";
import { HomeHero } from "@/components/shop/HomeHero";
import { PackageIcon } from "@/components/shop/icons";
import { ProductGrid } from "@/components/shop/ProductGrid";
import { EmptyState } from "@/components/ui/EmptyState";
import { outlineButton } from "@/components/ui/styles";
import {
  getCategoryTiles,
  getHomeProducts,
  getHomeShareImage,
  getShopSettings,
} from "@/lib/catalog";
import type { ProductCardData } from "@/lib/listing";
import { site } from "@/lib/site";

// Title and description come from the root layout.
export async function generateMetadata(
  _props: PageProps<"/">,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const image = await getHomeShareImage();
  const { openGraph } = await parent;
  return {
    alternates: { canonical: "/" },
    openGraph: {
      title: `${site.name}. ${site.tagline}`,
      siteName: site.name,
      locale: "en_GH",
      type: "website",
      url: "/",
      // Without photos, use the shop's default share image.
      images: image
        ? [
            {
              url: image,
              width: 1200,
              height: 630,
              alt: `${site.name}. ${site.tagline}`,
            },
          ]
        : openGraph?.images,
    },
  };
}

function ProductSection({
  id,
  title,
  products,
}: {
  id: string;
  title: string;
  products: ProductCardData[];
}) {
  if (products.length === 0) return null;
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-3 text-xl font-bold text-brand">
        {title}
      </h2>
      <ProductGrid products={products} />
    </section>
  );
}

/** One photo per category, so the banner shows what the shop sells. */
const HERO_CATEGORIES = ["sneakers", "ladies-bags", "perfumes"];

export default async function HomePage() {
  const [categories, { newArrivals, onSale }, { whatsapp }] = await Promise.all(
    [getCategoryTiles(), getHomeProducts(), getShopSettings()],
  );
  const heroPhotos = HERO_CATEGORIES.flatMap((slug) => {
    const inCategory = newArrivals.find((p) => p.categorySlug === slug);
    const image =
      inCategory?.image ?? categories.find((c) => c.slug === slug)?.image;
    return image ? [image] : [];
  });

  return (
    <div className="space-y-8">
      <HomeHero photos={heroPhotos} whatsapp={whatsapp} />

      <section aria-labelledby="categories">
        <h2 id="categories" className="mb-3 text-xl font-bold text-brand">
          What are you looking for?
        </h2>
        <CategoryTiles categories={categories} />
      </section>

      <ProductSection id="new" title="Just arrived" products={newArrivals} />
      <ProductSection id="sale" title="Special offers" products={onSale} />

      {newArrivals.length === 0 && onSale.length === 0 ? (
        <EmptyState
          icon={<PackageIcon />}
          title="New stock is on the way"
          message="Pick a category above, or send us a message on WhatsApp."
        />
      ) : (
        <div className="text-center">
          <Link href="/shop" className={outlineButton}>
            See all products
          </Link>
        </div>
      )}
    </div>
  );
}
