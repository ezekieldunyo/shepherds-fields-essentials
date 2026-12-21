import { Badge } from "@/components/ui/Badge";
import { isWaitingForPayment, type OrderState } from "@/lib/order-rules";
import { orderStatusLabel } from "@/lib/orders";

export function StatusBadge({ order }: { order: OrderState }) {
  const tone =
    order.status === "CANCELLED"
      ? "gray"
      : order.status === "PENDING"
        ? "amber"
        : "green";
  return (
    <Badge tone={tone}>
      {orderStatusLabel(order.status, order.fulfillment)}
    </Badge>
  );
}

export function PaymentBadge({ order }: { order: OrderState }) {
  if (order.paymentStatus === "PAID") return <Badge tone="green">Paid</Badge>;
  if (order.paymentStatus === "REFUNDED")
    return <Badge tone="gray">Refunded</Badge>;
  return (
    <Badge tone={order.status === "CANCELLED" ? "gray" : "amber"}>
      {isWaitingForPayment(order) ? "Waiting for payment" : "Not paid"}
    </Badge>
  );
}
