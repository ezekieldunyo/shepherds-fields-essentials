import Link from "next/link";
import { CategoryDrawing } from "./ProductPlaceholder";

export function CategoryTiles({
  categories,
}: {
  categories: { slug: string; name: string }[];
}) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      {categories.map((c) => (
        // An odd last tile fills its row on phones.
        <li key={c.slug} className="last:odd:col-span-2 sm:last:odd:col-span-1">
          <Link
            href={`/c/${c.slug}`}
            className="flex h-full min-h-24 flex-col items-center justify-center gap-2 rounded-2xl bg-white p-3 text-center text-sm font-semibold text-brand shadow-sm hover:bg-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <CategoryDrawing categorySlug={c.slug} className="size-10" />
            {c.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
