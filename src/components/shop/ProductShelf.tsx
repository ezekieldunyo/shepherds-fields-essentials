import Image from "next/image";
import Link from "next/link";
import { cardPrice, type ProductCardData } from "@/lib/listing";
import { formatGHS } from "@/lib/money";
import { ProductPlaceholder } from "./ProductPlaceholder";

/*
 * --col is the width of one product. Photos are square, so it's also where the
 * gold ledge starts. It's measured from the shelf unit (the @container), so
 * the ledge stays right under the photos at any screen size.
 * Phones: a row that swipes sideways. From md: 4 across.
 */
const trackClass = [
  "relative grid snap-x snap-mandatory scroll-px-6 grid-flow-col auto-cols-(--col) gap-3.5 overflow-x-auto px-6",
  "[--col:calc((100cqw-3rem)*0.44)] [--ledge:12px]",
  "bg-linear-to-b from-[#e9c675] to-[#b98528] bg-size-[100%_var(--ledge)] bg-position-[0_var(--col)] bg-no-repeat",
  "md:grid-flow-row md:grid-cols-[repeat(4,var(--col))] md:gap-6 md:overflow-visible md:px-10",
  "md:[--col:calc((100cqw-9.5rem)/4)] md:[--ledge:14px]",
].join(" ");

function ShelfItem({
  product,
  eager,
}: {
  product: ProductCardData;
  eager: boolean;
}) {
  const { name, image } = product;
  const { price, was, isFrom } = cardPrice(product);
  const soldOut = product.variants.every((v) => !v.inStock);

  return (
    // The outline is inside the card because the swiping row would cut it off.
    <Link
      href={`/p/${product.slug}`}
      className="flex h-full flex-col rounded-t-[14px] focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-brand"
    >
      <span className="relative block aspect-square overflow-hidden rounded-t-[14px]">
        {image ? (
          <Image
            src={image.src}
            // The name is right below, so don't read it out twice.
            alt={image.alt === name ? "" : image.alt}
            fill
            loading={eager ? "eager" : "lazy"}
            sizes="(min-width: 1120px) 242px, (min-width: 768px) 22vw, 42vw"
            className="object-cover"
          />
        ) : (
          <ProductPlaceholder categorySlug={product.categorySlug} />
        )}
      </span>
      <span className="mt-[calc(var(--ledge)+10px)] leading-tight font-semibold wrap-anywhere">
        {name}
      </span>
      <span className="pb-3.5 font-semibold text-brand">
        {isFrom && <span className="text-sm font-normal">From </span>}
        {formatGHS(price)}
        {was !== null && (
          <>
            {" "}
            <s className="text-sm font-normal text-ink/75">
              <span className="sr-only">was </span>
              {formatGHS(was)}
            </s>
          </>
        )}
        {soldOut && (
          <span className="block text-sm font-normal text-ink">Sold out</span>
        )}
      </span>
    </Link>
  );
}

/** One category on the home page: a heading and up to 4 products on a ledge. */
export function ProductShelf({
  slug,
  name,
  products,
  eager = false,
}: {
  slug: string;
  name: string;
  products: ProductCardData[];
  /** Load the photos at once, for the shelf nearest the top of the page. */
  eager?: boolean;
}) {
  const headingId = `shelf-${slug}`;
  return (
    <section aria-labelledby={headingId} className="pt-4.5">
      <div className="flex items-baseline justify-between gap-4 px-6 pb-3 md:px-10">
        <h2 id={headingId} className="font-display text-[26px] font-semibold">
          {name}
        </h2>
        <Link
          href={`/c/${slug}`}
          aria-label={`See all ${name}`}
          className="flex min-h-11 shrink-0 items-center rounded-md font-semibold text-brand underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          See all
        </Link>
      </div>
      <ul className={trackClass}>
        {products.map((product) => (
          <li key={product.slug} className="snap-start">
            <ShelfItem product={product} eager={eager} />
          </li>
        ))}
      </ul>
    </section>
  );
}
