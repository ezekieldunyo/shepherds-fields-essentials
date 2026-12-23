import Image from "next/image";
import Link from "next/link";
import { CategoryDrawing } from "./ProductPlaceholder";

export function CategoryTiles({
  categories,
}: {
  categories: {
    slug: string;
    name: string;
    image: { src: string; alt: string } | null;
  }[];
}) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      {categories.map((c) => (
        // An odd last tile fills its row on phones, with the name beside it.
        <li
          key={c.slug}
          className="group/tile last:odd:col-span-2 sm:last:odd:col-span-1"
        >
          <Link
            href={`/c/${c.slug}`}
            className="flex h-full flex-col overflow-hidden rounded-2xl bg-white text-center text-sm font-semibold text-brand shadow-sm group-last/tile:group-odd/tile:flex-row hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:group-last/tile:group-odd/tile:flex-col"
          >
            <span className="relative flex aspect-4/3 items-center justify-center bg-brand-light group-last/tile:group-odd/tile:w-1/2 sm:aspect-square sm:group-last/tile:group-odd/tile:w-auto">
              {c.image ? (
                <Image
                  src={c.image.src}
                  alt="" // The name is right below.
                  fill
                  sizes="(min-width: 1152px) 216px, (min-width: 640px) 20vw, 50vw"
                  className="object-cover"
                />
              ) : (
                <CategoryDrawing categorySlug={c.slug} className="size-14" />
              )}
            </span>
            <span className="flex min-h-11 flex-1 items-center justify-center px-2 py-2">
              {c.name}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
