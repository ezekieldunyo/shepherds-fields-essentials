import type { Metadata } from "next";
import Link from "next/link";
import { card, cardTitle } from "@/components/ui/styles";
import { getReports, REPORT_DAYS } from "@/lib/admin-reports";
import { requireAdmin } from "@/lib/auth";
import { formatDay } from "@/lib/dates";
import { formatGHS } from "@/lib/money";

export const metadata: Metadata = { title: "Sales reports" };

const productLink = "block min-h-11 py-2 focus-visible:outline-brand";

export default async function ReportsPage() {
  await requireAdmin();
  const { today, week, month, best, slow } = await getReports();
  const periods = [
    { title: "Today", from: null, ...today },
    {
      title: "This week",
      from: `Since Monday, ${formatDay(week.since)}`,
      ...week,
    },
    { title: "This month", from: `Since ${formatDay(month.since)}`, ...month },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-brand">Sales reports</h1>

      <section className={card}>
        <h2 className={cardTitle}>Money received</h2>
        <ul className="divide-y divide-gray-200">
          {periods.map(({ title, from, revenue, orders }) => (
            <li key={title} className="flex justify-between gap-3 py-3">
              <span>
                <span className="font-medium">{title}</span>
                {from && (
                  <span className="block text-sm text-gray-700">{from}</span>
                )}
              </span>
              <span className="shrink-0 text-right">
                <span className="text-xl font-bold text-brand">
                  {formatGHS(revenue)}
                </span>
                <span className="block text-sm text-gray-700">
                  {orders === 1 ? "1 new order" : `${orders} new orders`}
                </span>
              </span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-gray-700">
          Money counts on the day it was paid, without refunds. Orders count on
          the day they were placed, without cancelled ones and online orders
          that were never paid.
        </p>
      </section>

      <section className={card}>
        <h2 className={cardTitle}>Best sellers</h2>
        <p className="text-sm text-gray-700">
          Most items sold in the last {REPORT_DAYS} days.
        </p>
        {best.length === 0 ? (
          <p className="mt-2">No sales yet in these {REPORT_DAYS} days.</p>
        ) : (
          <ol className="mt-1 divide-y divide-gray-200">
            {best.map((product, index) => (
              <li key={product.id}>
                <Link
                  href={`/admin/products/${product.id}/edit`}
                  className={productLink}
                >
                  <span className="flex justify-between gap-3">
                    <span className="wrap-anywhere">
                      {index + 1}. {product.name}
                    </span>
                    <span className="shrink-0 font-semibold">
                      {product.quantity} sold
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className={card}>
        <h2 className={cardTitle}>Not selling</h2>
        <p className="text-sm text-gray-700">
          In stock, but nobody bought them in the last {REPORT_DAYS} days. A
          lower price or a new photo may help.
        </p>
        {slow.products.length === 0 ? (
          <p className="mt-2">Everything in stock has sold. Well done!</p>
        ) : (
          <ul className="mt-1 divide-y divide-gray-200">
            {slow.products.map((product) => (
              <li key={product.id}>
                <Link
                  href={`/admin/products/${product.id}/edit`}
                  className={productLink}
                >
                  <span className="wrap-anywhere">{product.name}</span>
                  <span className="block text-sm text-gray-700">
                    {product.lastSold
                      ? `Last sold ${formatDay(product.lastSold)}`
                      : `Never sold, added ${formatDay(product.added)}`}
                    {` · ${product.stock} in stock`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {slow.count > slow.products.length && (
          <p className="mt-2 text-sm text-gray-700">
            These are the {slow.products.length} oldest of {slow.count}.
          </p>
        )}
      </section>
    </div>
  );
}
