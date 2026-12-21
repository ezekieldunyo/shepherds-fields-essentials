import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { card } from "@/components/ui/styles";
import type { listOrders } from "@/lib/admin-orders";
import { formatDateTime } from "@/lib/dates";
import { formatGHS } from "@/lib/money";
import { PaymentBadge, StatusBadge } from "./OrderBadges";

type Orders = Awaited<ReturnType<typeof listOrders>>["orders"];

export function OrderList({ orders }: { orders: Orders }) {
  return (
    <ul className="space-y-3">
      {orders.map((order) => (
        <li key={order.id}>
          <Link
            href={`/admin/orders/${order.id}`}
            className={`${card} block hover:bg-brand-light focus-visible:outline-2 focus-visible:outline-brand`}
          >
            <span className="flex justify-between gap-3 font-semibold">
              <span className="min-w-0 truncate">{order.customer.name}</span>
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
              {order.attentionNote && <Badge tone="cta">Needs attention</Badge>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
