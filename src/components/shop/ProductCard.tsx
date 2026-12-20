import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { cardPrice, type ProductCardData } from "@/lib/listing";
import { formatGHS } from "@/lib/money";
import { ProductPlaceholder } from "./ProductPlaceholder";

export function ProductCard({ product }: { product: ProductCardData }) {
  const { price, was, isFrom } = cardPrice(product);
  const soldOut = product.variants.every((v) => !v.inStock);

  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-sm transition-shadow focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand hover:shadow-md">
      <div className="relative aspect-square">
        {product.image ? (
          <Image
            src={product.image.src}
            alt={product.image.alt}
            fill
            sizes="(min-width: 1152px) 264px, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className="object-cover"
          />
        ) : (
          <ProductPlaceholder categorySlug={product.categorySlug} />
        )}
        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          {soldOut ? (
            <Badge tone="gray">Sold out</Badge>
          ) : (
            <>
              {product.onSale && <Badge tone="cta">Sale</Badge>}
              {product.isNew && <Badge tone="brand">New</Badge>}
            </>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-3">
        {product.brand && (
          <p className="text-xs text-gray-600">{product.brand}</p>
        )}
        <h3 className="text-sm leading-snug font-medium">
          {/* The ::after covers the card, so the whole card is one link. */}
          <Link
            href={`/p/${product.slug}`}
            className="outline-none after:absolute after:inset-0"
          >
            {product.name}
          </Link>
        </h3>
        <p className="mt-auto pt-2 font-semibold text-brand">
          {isFrom && (
            <span className="text-xs font-normal text-gray-600">From </span>
          )}
          {formatGHS(price)}
          {was !== null && (
            <>
              {" "}
              <s className="text-xs font-normal text-gray-600">
                <span className="sr-only">was </span>
                {formatGHS(was)}
              </s>
            </>
          )}
        </p>
      </div>
    </article>
  );
}
