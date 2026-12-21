import type { Metadata } from "next";
import Link from "next/link";
import { StockButton } from "@/components/admin/StockDialog";
import { card, cardTitle, ctaButton } from "@/components/ui/styles";
import { getDashboard } from "@/lib/admin-dashboard";
import { requireAdmin } from "@/lib/auth";
import { formatGHS } from "@/lib/money";

export const metadata: Metadata = { title: "Dashboard" };

const tile = `${card} flex flex-col justify-between gap-1`;
const number = "text-2xl font-bold wrap-anywhere text-brand";

export default async function DashboardPage() {
  const admin = await requireAdmin();
  const { today, pending, flagged, lowCount, low } = await getDashboard();

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-brand">Hello, {admin.name}</h1>

      {flagged.length > 0 && (
        <section className="rounded-2xl border-2 border-cta bg-white p-4">
          <h2 className="text-lg font-semibold text-cta-dark">
            Orders that need your attention
          </h2>
          <ul className="mt-1 divide-y divide-gray-200">
            {flagged.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/admin/orders/${order.id}`}
                  className="block min-h-11 py-2"
                >
                  <span className="font-semibold text-brand underline">
                    {order.orderNumber}
                  </span>
                  <span className="line-clamp-2 text-sm wrap-anywhere">
                    {order.attentionNote}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid grid-cols-2 gap-3">
        <section className={tile}>
          <h2 className="text-sm font-medium">Sales today</h2>
          <p className={number}>{formatGHS(today.amount)}</p>
          <p className="text-sm text-gray-700">
            {today.payments === 1 ? "1 payment" : `${today.payments} payments`}
          </p>
        </section>
        <Link
          href="/admin/orders?status=new"
          className={`${tile} hover:bg-brand-light focus-visible:outline-2 focus-visible:outline-brand`}
        >
          <h2 className="text-sm font-medium">New orders</h2>
          <p className={number}>{pending}</p>
          <p className="text-sm text-brand underline">
            {pending > 0 ? "Confirm them" : "See orders"}
          </p>
        </Link>
      </div>

      <Link href="/admin/products/new" className={`${ctaButton} w-full`}>
        Add a product
      </Link>

      <section className={card}>
        <h2 className={cardTitle}>Low stock</h2>
        {low.length === 0 ? (
          <p className="mt-1">Everything has enough stock.</p>
        ) : (
          <ul className="mt-1 divide-y divide-gray-200">
            {low.map((v) => (
              <li
                key={v.id}
                className="flex items-center justify-between gap-3 py-2"
              >
                <Link
                  href={`/admin/products/${v.product.id}/edit`}
                  className="min-w-0 flex-1 py-1"
                >
                  <span className="wrap-anywhere">
                    {v.product.name} ({v.label})
                  </span>
                  <span
                    className={`block text-sm font-semibold ${v.stock === 0 ? "text-red-700" : "text-amber-800"}`}
                  >
                    {v.stock === 0 ? "Sold out" : `${v.stock} left`}
                  </span>
                </Link>
                <StockButton
                  variantId={v.id}
                  name={`${v.product.name} (${v.label})`}
                  stock={v.stock}
                />
              </li>
            ))}
          </ul>
        )}
        {lowCount > low.length && (
          <Link
            href="/admin/products?low=1"
            className="flex min-h-11 items-center font-semibold text-brand underline"
          >
            See all {lowCount}
          </Link>
        )}
      </section>
    </div>
  );
}
