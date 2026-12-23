import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { WhatsAppIcon } from "@/components/shop/icons";
import { PayButton } from "@/components/shop/PayButton";
import { OrderTimeline } from "@/components/shop/OrderTimeline";
import { OrderTotals } from "@/components/shop/OrderTotals";
import { TrackForm } from "@/components/shop/TrackForm";
import { Badge } from "@/components/ui/Badge";
import { brandButton, outlineButton } from "@/components/ui/styles";
import { getShopSettings } from "@/lib/catalog";
import { formatGHS } from "@/lib/money";
import { getOrderAccess } from "@/lib/order-access";
import { getOrderForPhone, orderStatusLabel } from "@/lib/orders";
import { formatGhanaPhone } from "@/lib/phone";
import { whatsappChatHref } from "@/lib/site";
import { normalizeOrderNumber } from "@/lib/validation/track";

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

/** Chose "Pay now" but hasn't paid yet. */
const needsPayment = (order: Order) =>
  order.paymentMethod === "PAYSTACK" &&
  order.status === "PENDING" &&
  order.paymentStatus === "UNPAID";

/** What happens next, in plain steps. */
function nextSteps(
  order: Order,
  phone: string,
  pickupAddress: string,
): string[] {
  const isPickup = order.fulfillment === "PICKUP";
  if (needsPayment(order)) {
    return [
      `Pay ${formatGHS(order.total)} with Mobile Money or card.`,
      "We'll start on your order as soon as your payment is confirmed.",
    ];
  }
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
          ? `We'll tell you when it's ready to pick up at ${pickupAddress}.`
          : "We'll agree a delivery time with you.",
        ...pay,
      ];
    case "CONFIRMED":
      return [
        `We're getting your order ready for ${isPickup ? "pickup" : "delivery"}.`,
        ...pay,
      ];
    case "READY_FOR_PICKUP":
      return [`Pick up your order at ${pickupAddress}.`, ...pay];
    case "OUT_FOR_DELIVERY":
      return ["Your order is on its way.", ...pay];
    case "COMPLETED":
      return [
        "You have your items. Thank you for buying from us, please come again!",
      ];
    case "CANCELLED":
      return ["This order was cancelled. Message us if you have a question."];
  }
}

function paymentText(order: Order): string {
  if (order.paymentStatus === "PAID") return "Paid";
  if (order.paymentStatus === "REFUNDED") return "Refunded";
  if (order.paymentMethod === "PAYSTACK") return "Not paid yet";
  return order.fulfillment === "PICKUP" ? "Pay at pickup" : "Pay on delivery";
}

function statusTone(status: Order["status"]) {
  if (status === "CANCELLED") return "gray";
  return status === "PENDING" ? "amber" : "green";
}

async function OrderDetails({ params }: Props) {
  const orderNumber = (await params).orderNumber.toUpperCase();
  const phone = await getOrderAccess(orderNumber);
  await connection(); // Never prefetch or cache: the payment status changes.
  const { whatsapp, pickupAddress } = await getShopSettings();
  const order = phone ? await getOrderForPhone(orderNumber, phone) : null;

  // The same answer whether the order doesn't exist or isn't this customer's.
  if (!order || !phone) {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-brand">Track your order</h1>
          <p>To keep your order private, please enter your phone number.</p>
        </div>
        <TrackForm orderNumber={normalizeOrderNumber(orderNumber) ?? ""} />
        <a
          href={whatsappChatHref(whatsapp)}
          target="_blank"
          rel="noopener noreferrer"
          className={outlineButton}
        >
          <WhatsAppIcon className="size-5" />
          Need help? Message us
        </a>
      </div>
    );
  }

  const isPickup = order.fulfillment === "PICKUP";
  const unpaid = needsPayment(order);
  const question = `Hello, I have a question about my order ${order.orderNumber}.`;

  return (
    <div className="space-y-4">
      <section className={card}>
        <h1 className="text-2xl font-bold text-brand">
          {unpaid
            ? "We've kept your order. Please pay to finish."
            : order.status === "PENDING"
              ? "Thank you! We've got your order."
              : order.status === "CONFIRMED" && order.paymentStatus === "PAID"
                ? "Thank you! Your order is confirmed."
                : "Your order"}
        </h1>
        <dl className="mt-3 grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2">
          <dt className="text-sm text-gray-700">Order number</dt>
          <dd className="text-lg font-bold">{order.orderNumber}</dd>
          <dt className="text-sm text-gray-700">Status</dt>
          <dd>
            <Badge tone={statusTone(order.status)}>
              {orderStatusLabel(order.status, order.fulfillment)}
            </Badge>
          </dd>
          <dt className="text-sm text-gray-700">Payment</dt>
          <dd>{paymentText(order)}</dd>
        </dl>
        {unpaid && (
          <div className="mt-4">
            <PayButton orderNumber={order.orderNumber}>
              Pay {formatGHS(order.total)} now
            </PayButton>
          </div>
        )}
      </section>

      <section className={card}>
        <h2 className={cardTitle}>Order progress</h2>
        <OrderTimeline
          order={order}
          placedOn={dateFormat.format(order.createdAt)}
        />
      </section>

      <section className={card}>
        <h2 className={cardTitle}>What happens next</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          {nextSteps(order, phone, pickupAddress).map((step) => (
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
            ? pickupAddress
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
          href={`${whatsappChatHref(whatsapp)}?text=${encodeURIComponent(question)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={brandButton}
        >
          <WhatsAppIcon className="size-5" />
          Ask about this order
        </a>
        <Link href="/shop" className={outlineButton}>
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
