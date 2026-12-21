import type { Metadata } from "next";
import { CategoryTiles } from "@/components/shop/CategoryTiles";
import { WhatsAppIcon } from "@/components/shop/icons";
import { ProductGrid } from "@/components/shop/ProductGrid";
import { EmptyState } from "@/components/ui/EmptyState";
import { ctaButton } from "@/components/ui/styles";
import { getCategories, getHomeProducts, getShopSettings } from "@/lib/catalog";
import type { ProductCardData } from "@/lib/listing";
import { site, whatsappChatHref } from "@/lib/site";

// Title and description come from the root layout.
export const metadata: Metadata = { alternates: { canonical: "/" } };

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

export default async function HomePage() {
  const [categories, { newArrivals, onSale }, { whatsapp }] = await Promise.all(
    [getCategories(), getHomeProducts(), getShopSettings()],
  );

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-brand px-5 py-7 text-white sm:px-8 sm:py-10">
        <h1 className="text-2xl leading-tight font-bold sm:text-3xl">
          {site.tagline}
        </h1>
        <p className="mt-2 max-w-lg text-white/90">
          Perfumes, body care, ladies&apos; bags and sneakers from our shop in
          Kasoa.
        </p>
        <a
          href={whatsappChatHref(whatsapp)}
          target="_blank"
          rel="noopener noreferrer"
          className={`${ctaButton} mt-5`}
        >
          <WhatsAppIcon className="size-5" />
          Order on WhatsApp
        </a>
      </section>

      <section aria-labelledby="categories">
        <h2 id="categories" className="mb-3 text-xl font-bold text-brand">
          Shop by category
        </h2>
        <CategoryTiles categories={categories} />
      </section>

      <ProductSection id="new" title="New arrivals" products={newArrivals} />
      <ProductSection id="sale" title="On sale" products={onSale} />

      {newArrivals.length === 0 && onSale.length === 0 && (
        <EmptyState
          title="New stock is on the way"
          message="Choose a category above, or send us a message on WhatsApp."
        />
      )}
    </div>
  );
}
