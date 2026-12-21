import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Pager } from "@/components/admin/Pager";
import { EmptyState } from "@/components/ui/EmptyState";
import { brandButton, card, field } from "@/components/ui/styles";
import { listCustomers } from "@/lib/admin-customers";
import { requireAdmin } from "@/lib/auth";
import { formatDay } from "@/lib/dates";
import { formatGHS } from "@/lib/money";
import { formatGhanaPhone } from "@/lib/phone";
import { customerFiltersSchema } from "@/lib/validation/admin-shop";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage({
  searchParams,
}: PageProps<"/admin/customers">) {
  await requireAdmin();
  const filters = customerFiltersSchema.parse(await searchParams);
  const { q, page } = filters;
  const { customers, hasMore } = await listCustomers(filters);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-brand">Customers</h1>
      <Form action="/admin/customers" role="search" className="flex gap-2">
        <label htmlFor="customer-q" className="sr-only">
          Search by name or phone number
        </label>
        <input
          key={q} // Shows the current search after moving between pages.
          id="customer-q"
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Name or phone"
          className={field}
        />
        <button type="submit" className={brandButton}>
          Search
        </button>
      </Form>
      {q && (
        <Link
          href="/admin/customers"
          className="inline-flex min-h-11 items-center font-semibold text-brand underline"
        >
          Show all customers
        </Link>
      )}

      {customers.length === 0 ? (
        <EmptyState
          title="No customers here"
          message={
            q
              ? "Nobody matches. Try another name or number."
              : "People show up here after their first order."
          }
        />
      ) : (
        <ul className="space-y-3">
          {customers.map((c) => (
            <li key={c.id}>
              <Link
                href={`/admin/customers/${c.id}`}
                className={`${card} block hover:bg-brand-light focus-visible:outline-2 focus-visible:outline-brand`}
              >
                <span className="flex justify-between gap-3 font-semibold">
                  <span className="min-w-0 truncate">{c.name}</span>
                  <span className="shrink-0">{formatGHS(c.spent)}</span>
                </span>
                <span className="mt-0.5 flex flex-wrap justify-between gap-x-3 text-sm text-gray-700">
                  <span>{formatGhanaPhone(c.phone)}</span>
                  <span>
                    {c.orders === 1 ? "1 order" : `${c.orders} orders`}
                  </span>
                </span>
                {c.lastOrder && (
                  <span className="block text-sm text-gray-700">
                    Last order: {formatDay(c.lastOrder)}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pager
        path="/admin/customers"
        params={{ ...(q && { q }) }}
        page={page}
        hasMore={hasMore}
      />
    </div>
  );
}
