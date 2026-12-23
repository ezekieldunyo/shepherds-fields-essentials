import type { Metadata, ResolvingMetadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductGallery } from "@/components/shop/ProductGallery";
import { ProductPlaceholder } from "@/components/shop/ProductPlaceholder";
import { VariantPicker } from "@/components/shop/VariantPicker";
import { Badge } from "@/components/ui/Badge";
import { getProduct, getProductSlugs, getShopSettings } from "@/lib/catalog";
import { formatGHS } from "@/lib/money";
import { absoluteUrl, site } from "@/lib/site";

type Props = PageProps<"/p/[slug]">;

// Build the whole page before responding. Without this, Next.js streams a
// shell first and a hidden product would answer 200 instead of 404.
export const ensureStatic = "navigation";

/** Newest products are built ahead of time; the rest on their first visit. */
const PRERENDER_LIMIT = 100;

export async function generateStaticParams() {
  const products = await getProductSlugs();
  // Next.js needs at least one value; an unknown slug renders as not found.
  return products.length > 0
    ? products.slice(0, PRERENDER_LIMIT).map(({ slug }) => ({ slug }))
    : [{ slug: "none" }];
}

export async function generateMetadata(
  { params }: Props,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return { title: "Page not found" };
  const title = product.name;
  const description = [
    product.description,
    `${product.variants.some((v) => v.price > product.variants[0].price) ? "From " : ""}${formatGHS(product.variants[0].price)} at ${site.name}, Kasoa.`,
  ]
    .filter(Boolean)
    .join(" ");
  const path = `/p/${product.slug}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: site.name,
      // Without a photo, use the shop's default share image.
      images: product.shareImage
        ? [
            {
              url: product.shareImage,
              width: 1200,
              height: 630,
              alt: product.name,
            },
          ]
        : (await parent).openGraph?.images,
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  const { category } = product;
  const { whatsapp } = await getShopSettings();

  return (
    <article className="grid gap-6 md:grid-cols-2 md:gap-8">
      {product.images.length > 0 ? (
        <ProductGallery images={product.images} />
      ) : (
        <div className="aspect-square overflow-hidden rounded-2xl shadow-sm">
          <ProductPlaceholder
            categorySlug={category.slug}
            caption="Photo coming soon"
          />
        </div>
      )}

      <div className="space-y-5">
        <div>
          <Link
            href={`/c/${category.slug}`}
            className="-my-1 inline-flex min-h-11 items-center text-sm font-medium text-brand underline underline-offset-4"
          >
            {category.name}
          </Link>
          <h1 className="text-2xl leading-tight font-bold">{product.name}</h1>
          {(product.brand || product.gender) && (
            <p className="mt-1 text-sm text-gray-700">
              {[product.brand, product.gender].filter(Boolean).join(" · ")}
            </p>
          )}
          {(product.onSale || product.isNew) && (
            <div className="mt-2 flex gap-1">
              {product.onSale && <Badge tone="cta">Sale</Badge>}
              {product.isNew && <Badge tone="brand">New</Badge>}
            </div>
          )}
        </div>

        <VariantPicker
          key={product.slug}
          productName={product.name}
          productUrl={absoluteUrl(`/p/${product.slug}`)}
          whatsappNumber={whatsapp}
          variants={product.variants}
        />

        {product.description && (
          <section className="rounded-2xl bg-white p-4 shadow-sm">
            <h2 className="font-semibold text-brand">Description</h2>
            <p className="mt-1 whitespace-pre-line text-gray-800">
              {product.description}
            </p>
          </section>
        )}
      </div>
    </article>
  );
}
