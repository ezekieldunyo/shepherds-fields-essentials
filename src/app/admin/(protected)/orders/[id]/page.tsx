import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderActions, SortedButton } from "@/components/admin/OrderActions";
import { PaymentBadge, StatusBadge } from "@/components/admin/OrderBadges";
import { PhoneIcon, WhatsAppIcon } from "@/components/shop/icons";
import { OrderTotals } from "@/components/shop/OrderTotals";
import {
  brandButton,
  card,
  cardTitle,
  outlineButton,
} from "@/components/ui/styles";
import { getOrder } from "@/lib/admin-orders";
import { requireAdmin } from "@/lib/auth";
import { getShopSettings } from "@/lib/catalog";
import { formatDateTime } from "@/lib/dates";
import { formatGHS } from "@/lib/money";
import {
  canCancel,
  canRecordCash,
  isWaitingForPayment,
  needsRefund,
  nextStatus,
} from "@/lib/order-rules";
import { formatGhanaPhone } from "@/lib/phone";
import { site, telHref, whatsappChatHref } from "@/lib/site";

export const metadata: Metadata = { title: "Order" };

const channels: Record<string, string> = {
  cash: "Cash",
  mobile_money: "Mobile Money",
  card: "Card",
};

export default async function OrderPage({
  params,
}: PageProps<"/admin/orders/[id]">) {
  await requireAdmin();
  const order = await getOrder((await params).id);
  if (!order) notFound();

  const { customer } = order;
  const { pickupAddress } = await getShopSettings();
  const isPickup = order.fulfillment === "PICKUP";
  const greeting = `Hello ${customer.name}, this is ${site.name} about your order ${order.orderNumber}.`;

  return (
    <div className="space-y-4">
      <div>
        <Link
          href="/admin/orders"
          className="inline-flex min-h-11 items-center font-medium text-brand"
        >
          ‹ All orders
        </Link>
        <h1 className="text-2xl font-bold text-brand">{order.orderNumber}</h1>
        <p className="text-gray-700">{formatDateTime(order.createdAt)}</p>
        <p className="mt-2 flex flex-wrap gap-2">
          <StatusBadge order={order} />
          <PaymentBadge order={order} />
        </p>
      </div>

      {order.attentionNote && (
        <section className="space-y-3 rounded-2xl border-2 border-cta bg-white p-4">
          <h2 className="text-lg font-semibold text-cta-dark">
            Needs your attention
          </h2>
          <p className="wrap-anywhere whitespace-pre-line">
            {order.attentionNote}
          </p>
          <SortedButton id={order.id} seen={order.attentionNote} />
        </section>
      )}

      <section aria-label="What to do next" className={`${card} space-y-3`}>
        {isWaitingForPayment(order) && (
          <p>
            The customer chose to pay online and hasn&apos;t paid yet. The order
            confirms itself when the payment arrives.
          </p>
        )}
        {order.status === "COMPLETED" && <p>This order is finished.</p>}
        {order.status === "CANCELLED" && <p>This order was cancelled.</p>}
        <OrderActions
          id={order.id}
          next={nextStatus(order)}
          canRecordCash={canRecordCash(order)}
          canCancel={canCancel(order)}
          needsRefund={needsRefund(order)}
          isPaid={order.paymentStatus === "PAID"}
          paidOnline={order.paymentMethod === "PAYSTACK"}
          total={formatGHS(order.total)}
        />
      </section>

      <section className={card}>
        <h2 className={cardTitle}>Customer</h2>
        <p className="mt-1 wrap-anywhere">
          {customer.name}
          <br />
          {formatGhanaPhone(customer.phone)}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <a href={telHref(customer.phone)} className={`${brandButton} px-3!`}>
            <PhoneIcon className="size-5 shrink-0" />
            Call
          </a>
          <a
            href={`${whatsappChatHref(customer.phone)}?text=${encodeURIComponent(greeting)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`${outlineButton} px-3!`}
          >
            <WhatsAppIcon className="size-5 shrink-0" />
            WhatsApp
          </a>
        </div>
      </section>

      <section className={card}>
        <h2 className={cardTitle}>Items</h2>
        <ul className="my-3 space-y-2">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-4">
              <span>
                {item.quantity} × {item.productName} ({item.variantLabel})
              </span>
              <span className="shrink-0">
                {formatGHS(item.unitPrice * item.quantity)}
              </span>
            </li>
          ))}
        </ul>
        <OrderTotals {...order} promoCode={order.promoCode?.code ?? null} />
      </section>

      <section className={card}>
        <h2 className={cardTitle}>{isPickup ? "Pickup" : "Delivery"}</h2>
        <p className="mt-1 wrap-anywhere whitespace-pre-line">
          {isPickup
            ? `The customer collects at ${pickupAddress}.`
            : [order.deliveryZone?.name, order.address]
                .filter(Boolean)
                .join("\n")}
        </p>
        {order.notes && (
          <p className="mt-2 wrap-anywhere whitespace-pre-line">
            <strong>Customer&apos;s note:</strong> {order.notes}
          </p>
        )}
      </section>

      <section className={card}>
        <h2 className={cardTitle}>Payment</h2>
        <p className="mt-1">
          {order.paymentMethod === "PAYSTACK"
            ? "Online with Paystack"
            : isPickup
              ? "Pay at pickup"
              : "Pay on delivery"}
        </p>
        {order.payments.length > 0 && (
          <ul className="mt-2 space-y-1">
            {order.payments.map((payment) => (
              <li key={payment.reference}>
                {formatGHS(payment.amount)} received (
                {channels[payment.channel ?? ""] ?? "Paystack"})
                <span className="block text-sm wrap-anywhere text-gray-700">
                  Reference: {payment.reference}
                </span>
              </li>
            ))}
          </ul>
        )}
        {order.cancelNote && (
          <p className="mt-2 wrap-anywhere whitespace-pre-line">
            <strong>Cancel / refund note:</strong> {order.cancelNote}
          </p>
        )}
      </section>
    </div>
  );
}
