import type { Metadata, ResolvingMetadata } from "next";
import Link from "next/link";
import { PackageIcon } from "@/components/shop/icons";
import { ProductShelf } from "@/components/shop/ProductShelf";
import { EmptyState } from "@/components/ui/EmptyState";
import { focus } from "@/components/ui/styles";
import { getHomeShareImage, getHomeShelves } from "@/lib/catalog";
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

export default async function HomePage() {
  const categories = await getHomeShelves();
  const shelves = categories.filter((c) => c.products.length > 0);

  return (
    <>
      <div className="mx-auto w-full max-w-[1120px] px-5 pt-7 pb-3 text-center">
        <h1 className="font-display text-[clamp(38px,7vw,70px)] leading-[1.04] font-semibold text-balance text-brand">
          {site.tagline}
        </h1>
        <p className="mx-auto mt-3.5 max-w-[46ch]">
          Take a look along our shelves, then order online or on WhatsApp.
        </p>
        <nav aria-label="Categories">
          <ul className="mt-5.5 flex flex-wrap justify-center gap-2">
            {categories.map(({ slug, name }) => (
              <li key={slug}>
                <Link
                  href={`/c/${slug}`}
                  className={`flex min-h-[46px] items-center rounded-full bg-white px-4 font-semibold hover:bg-brand-light ${focus}`}
                >
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {shelves.length > 0 ? (
        <div className="@container mx-auto mt-7 w-full max-w-[1120px] flex-1 rounded-t-[160px] border-2 border-b-0 border-[#d8a84a] bg-[#fff6f0] pt-14 pb-2">
          {shelves.map((shelf, i) => (
            <ProductShelf key={shelf.slug} {...shelf} eager={i === 0} />
          ))}
        </div>
      ) : (
        <div className="px-4 py-8">
          <EmptyState
            icon={<PackageIcon />}
            title="New stock is on the way"
            message="Pick a category above, or send us a message on WhatsApp."
          />
        </div>
      )}
    </>
  );
}
