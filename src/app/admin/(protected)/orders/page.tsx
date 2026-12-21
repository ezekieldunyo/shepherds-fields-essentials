import type { Metadata } from "next";
import Link from "next/link";
import { PaymentBadge, StatusBadge } from "@/components/admin/OrderBadges";
import { OrderFilters } from "@/components/admin/OrderFilters";
import { Pager } from "@/components/admin/Pager";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { card } from "@/components/ui/styles";
import { listOrders } from "@/lib/admin-orders";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/dates";
import { formatGHS } from "@/lib/money";
import {
  ORDER_DATE_FILTERS,
  ORDER_STATUS_FILTERS,
  orderFiltersSchema,
} from "@/lib/validation/admin-orders";

export const metadata: Metadata = { title: "Orders" };

export default async function OrdersPage({
  searchParams,
}: PageProps<"/admin/orders">) {
  await requireAdmin();
  const filters = orderFiltersSchema.parse(await searchParams);
  const { status, date, page } = filters;
  const { orders, hasMore } = await listOrders(filters);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-brand">Orders</h1>
      <OrderFilters
        status={status}
        date={date}
        statuses={ORDER_STATUS_FILTERS}
        dates={ORDER_DATE_FILTERS}
      />
      {orders.length === 0 ? (
        <EmptyState
          title="No orders here"
          message={
            status === "all" && date === "any"
              ? "New orders will show up here."
              : "Try another choice above."
          }
        />
      ) : (
        <ul className="space-y-3">
          {orders.map((order) => (
            <li key={order.id}>
              <Link
                href={`/admin/orders/${order.id}`}
                className={`${card} block hover:bg-brand-light focus-visible:outline-2 focus-visible:outline-brand`}
              >
                <span className="flex justify-between gap-3 font-semibold">
                  <span className="min-w-0 truncate">
                    {order.customer.name}
                  </span>
                  <span className="shrink-0">{formatGHS(order.total)}</span>
                </span>
                <span className="mt-0.5 flex flex-wrap justify-between gap-x-3 text-sm text-gray-700">
                  <span>{order.orderNumber}</span>
                  <span>{formatDateTime(order.createdAt)}</span>
                </span>
                <span className="mt-2 flex flex-wrap gap-2">
                  <StatusBadge order={order} />
                  <PaymentBadge order={order} />
                  <Badge tone="gray">
                    {order.fulfillment === "PICKUP" ? "Pickup" : "Delivery"}
                  </Badge>
                  {order.attentionNote && (
                    <Badge tone="cta">Needs attention</Badge>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pager
        path="/admin/orders"
        params={{ status, date }}
        page={page}
        hasMore={hasMore}
      />
    </div>
  );
}
