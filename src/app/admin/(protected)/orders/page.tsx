import type { Metadata } from "next";
import { OrderFilters } from "@/components/admin/OrderFilters";
import { OrderList } from "@/components/admin/OrderList";
import { Pager } from "@/components/admin/Pager";
import { EmptyState } from "@/components/ui/EmptyState";
import { listOrders } from "@/lib/admin-orders";
import { requireAdmin } from "@/lib/auth";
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
        <OrderList orders={orders} />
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
