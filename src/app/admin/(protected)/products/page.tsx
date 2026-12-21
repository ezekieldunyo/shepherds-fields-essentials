import type { Metadata } from "next";
import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { Pager } from "@/components/admin/Pager";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { brandButton, card, ctaButton, field } from "@/components/ui/styles";
import { listProducts } from "@/lib/admin-products";
import { requireAdmin } from "@/lib/auth";
import { formatGHS } from "@/lib/money";
import { productFiltersSchema } from "@/lib/validation/admin-products";

export const metadata: Metadata = { title: "Products" };

export default async function ProductsPage({
  searchParams,
}: PageProps<"/admin/products">) {
  await requireAdmin();
  const filters = productFiltersSchema.parse(await searchParams);
  const { q, low, page } = filters;
  const { products, hasMore } = await listProducts(filters);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-brand">
          {low ? "Low stock" : "Products"}
        </h1>
        <Link href="/admin/products/new" className={ctaButton}>
          Add a product
        </Link>
      </div>
      <Form action="/admin/products" role="search" className="flex gap-2">
        <label htmlFor="q" className="sr-only">
          Search by name or brand
        </label>
        <input
          key={q} // Shows the current search after moving between pages.
          id="q"
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Name or brand"
          className={field}
        />
        <button type="submit" className={brandButton}>
          Search
        </button>
      </Form>
      {(q || low) && (
        <Link
          href="/admin/products"
          className="inline-flex min-h-11 items-center font-semibold text-brand underline"
        >
          Show all products
        </Link>
      )}

      {products.length === 0 ? (
        <EmptyState
          title="No products here"
          message={
            q || low
              ? "Nothing matches. Try another word."
              : "Add your first product to start selling."
          }
        />
      ) : (
        <ul className="space-y-3">
          {products.map((p) => (
            <li key={p.id}>
              <Link
                href={`/admin/products/${p.id}/edit`}
                className={`${card} flex gap-3 hover:bg-brand-light focus-visible:outline-2 focus-visible:outline-brand`}
              >
                {p.image ? (
                  <Image
                    src={p.image}
                    alt=""
                    width={64}
                    height={64}
                    className="size-16 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <span className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-brand-light text-center text-xs text-brand">
                    No photo
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="font-semibold wrap-anywhere">{p.name}</span>
                  <span className="block text-sm text-gray-700">
                    {[p.category, p.brand].filter(Boolean).join(" · ")}
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                    {p.price !== null && (
                      <span className="font-medium">
                        {p.hasOtherPrices && "From "}
                        {formatGHS(p.price)}
                      </span>
                    )}
                    <span>{p.stock} in stock</span>
                    {!p.isActive && <Badge tone="gray">Hidden</Badge>}
                    {p.isActive && p.stock === 0 && (
                      <Badge tone="amber">Sold out</Badge>
                    )}
                    {p.isActive && p.stock > 0 && p.isLow && (
                      <Badge tone="amber">Low stock</Badge>
                    )}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pager
        path="/admin/products"
        params={{ ...(q && { q }), ...(low && { low }) }}
        page={page}
        hasMore={hasMore}
      />
    </div>
  );
}
