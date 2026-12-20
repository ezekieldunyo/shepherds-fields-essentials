import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { WhatsAppIcon } from "@/components/shop/icons";
import { OrderTotals } from "@/components/shop/OrderTotals";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { brandButton, outlineButton } from "@/components/ui/styles";
import { formatGHS } from "@/lib/money";
import { getCustomerPhone } from "@/lib/order-access";
import { getOrderForPhone, orderStatusLabel } from "@/lib/orders";
import { formatGhanaPhone } from "@/lib/phone";
import { site, whatsappChatHref } from "@/lib/site";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false },
};

type Props = Pick<PageProps<"/order/[orderNumber]">, "params">;
type Order = NonNullable<Awaited<ReturnType<typeof getOrderForPhone>>>;

const card = "rounded-2xl bg-white p-4 shadow-sm";
const cardTitle = "text-lg font-semibold text-brand";

// Ghana time, whatever time zone the server runs in (NF-11).
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Accra",
});

/** What happens next, in plain steps. */
function nextSteps(order: Order, phone: string): string[] {
  const isPickup = order.fulfillment === "PICKUP";
  const pay =
    order.paymentStatus === "PAID"
      ? []
      : [
          `Pay ${formatGHS(order.total)} when you ${isPickup ? "collect" : "receive"} your items.`,
        ];
  switch (order.status) {
    case "PENDING":
      return [
        `We'll call or WhatsApp you on ${formatGhanaPhone(phone)} to confirm your order.`,
        isPickup
          ? `We'll tell you when it's ready to pick up at ${site.location}.`
          : "We'll agree a delivery time with you.",
        ...pay,
      ];
    case "CONFIRMED":
      return [
        `We're getting your order ready for ${isPickup ? "pickup" : "delivery"}.`,
        ...pay,
      ];
    case "READY_FOR_PICKUP":
      return [`Pick up your order at ${site.location}.`, ...pay];
    case "OUT_FOR_DELIVERY":
      return ["Your order is on its way.", ...pay];
    case "COMPLETED":
      return ["This order is complete. Thank you for shopping with us!"];
    case "CANCELLED":
      return ["This order was cancelled. Message us if you have a question."];
  }
}

function paymentText(order: Order): string {
  if (order.paymentStatus === "PAID") return "Paid";
  if (order.paymentStatus === "REFUNDED") return "Refunded";
  return order.fulfillment === "PICKUP" ? "Pay at pickup" : "Pay on delivery";
}

function statusTone(status: Order["status"]) {
  if (status === "CANCELLED") return "gray";
  return status === "PENDING" ? "amber" : "green";
}

async function OrderDetails({ params }: Props) {
  const orderNumber = (await params).orderNumber.toUpperCase();
  const phone = await getCustomerPhone();
  const order = phone ? await getOrderForPhone(orderNumber, phone) : null;

  // The same answer whether the order doesn't exist or isn't this customer's.
  if (!order || !phone) {
    return (
      <EmptyState
        heading="h1"
        title="We can't show this order here"
        message="Open it on the phone or browser you ordered with, or send us your order number on WhatsApp."
      >
        <a
          href={whatsappChatHref(site.whatsapp.e164)}
          target="_blank"
          rel="noopener noreferrer"
          className={brandButton}
        >
          <WhatsAppIcon className="size-5" />
          Message us
        </a>
        <Link href="/" className={outlineButton}>
          Go to the shop
        </Link>
      </EmptyState>
    );
  }

  const isPickup = order.fulfillment === "PICKUP";
  const question = `Hello, I have a question about my order ${order.orderNumber}.`;

  return (
    <div className="space-y-4">
      <section className={card}>
        <h1 className="text-2xl font-bold text-brand">
          {order.status === "PENDING"
            ? "Thank you! We've got your order."
            : "Your order"}
        </h1>
        <dl className="mt-3 grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2">
          <dt className="text-sm text-gray-700">Order number</dt>
          <dd className="text-lg font-bold">{order.orderNumber}</dd>
          <dt className="text-sm text-gray-700">Placed</dt>
          <dd>{dateFormat.format(order.createdAt)}</dd>
          <dt className="text-sm text-gray-700">Status</dt>
          <dd>
            <Badge tone={statusTone(order.status)}>
              {orderStatusLabel(order.status, order.fulfillment)}
            </Badge>
          </dd>
          <dt className="text-sm text-gray-700">Payment</dt>
          <dd>{paymentText(order)}</dd>
        </dl>
      </section>

      <section className={card}>
        <h2 className={cardTitle}>What happens next</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          {nextSteps(order, phone).map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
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
        <p className="mt-1 whitespace-pre-line">
          {isPickup
            ? site.location
            : [order.deliveryZone?.name, order.address]
                .filter(Boolean)
                .join("\n")}
        </p>
        {order.notes && (
          <p className="mt-2 whitespace-pre-line text-gray-700">
            Notes: {order.notes}
          </p>
        )}
      </section>

      <div className="flex flex-wrap gap-3">
        <a
          href={`${whatsappChatHref(site.whatsapp.e164)}?text=${encodeURIComponent(question)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={brandButton}
        >
          <WhatsAppIcon className="size-5" />
          Ask about this order
        </a>
        <Link href="/" className={outlineButton}>
          Continue shopping
        </Link>
      </div>
    </div>
  );
}

export default function OrderPage({ params }: Props) {
  return (
    <div className="mx-auto max-w-2xl">
      <Suspense
        fallback={
          <div
            role="status"
            aria-label="Loading your order"
            className="h-64 rounded-2xl bg-white shadow-sm motion-safe:animate-pulse"
          />
        }
      >
        <OrderDetails params={params} />
      </Suspense>
    </div>
  );
}
