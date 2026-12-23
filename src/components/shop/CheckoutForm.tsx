"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type SyntheticEvent } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  brandButton,
  ctaButton,
  field,
  outlineButton,
} from "@/components/ui/styles";
import { cart, useCart } from "@/lib/cart-store";
import { formatGHS } from "@/lib/money";
import type {
  FieldErrors,
  OrderField,
  OrderFormInput,
} from "@/lib/validation/checkout";
import { placeOrder } from "@/server/actions/checkout";
import { CartSkeleton, EmptyCart, QuoteFailed } from "./CartView";
import { OrderTotals } from "./OrderTotals";
import { useQuote } from "./useQuote";

type Props = {
  zones: { id: string; name: string; fee: number }[];
  pickupAddress: string;
};

const card = "space-y-4 rounded-2xl bg-white p-4 shadow-sm";
const cardTitle = "text-lg font-semibold text-brand";
const labelClass = "text-sm font-medium";
const radio = "size-5 shrink-0 accent-brand";
const choice =
  "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-gray-400 px-3 py-2 has-checked:border-brand has-checked:bg-brand-light has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand";

/** 32 random hex digits. Unlike randomUUID, this also works without HTTPS. */
function newCheckoutId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function ErrorText({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-sm font-medium text-red-700">
      {message}
    </p>
  );
}

/** Guest checkout (C-07, C-08, C-10). All prices come from the server. */
export function CheckoutForm({ zones, pickupAddress }: Props) {
  const router = useRouter();
  const lines = useCart();
  const form = useRef<HTMLFormElement>(null);

  const [fulfillment, setFulfillment] = useState<"PICKUP" | "DELIVERY">(
    "PICKUP",
  );
  const [zoneId, setZoneId] = useState("");
  const [promoInput, setPromoInput] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [cartChanged, setCartChanged] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [paymentMethod, setPaymentMethod] =
    useState<OrderFormInput["paymentMethod"]>("PAYSTACK");
  const [placedOrder, setPlacedOrder] = useState<{
    orderNumber: string;
    payUrl?: string;
  } | null>(null);
  // Reused while the same order is being retried, so it's only saved once.
  const lastTry = useRef<{ details: string; checkoutId: string } | null>(null);

  const { quote, isCurrent, failed, refresh } = useQuote(
    lines?.length ? { lines, fulfillment, zoneId, promoCode } : null,
  );

  if (lines === null) return <CartSkeleton />;
  if (lines.length === 0) {
    // Also seen for a moment on the way to the order page, or after "Back".
    return placedOrder ? (
      <EmptyState
        title={
          placedOrder.payUrl
            ? "Opening the payment page…"
            : "Thank you! We've got your order."
        }
        message={
          placedOrder.payUrl
            ? `Your order ${placedOrder.orderNumber} is saved. If the payment page doesn't open, you can pay from your order.`
            : `Your order number is ${placedOrder.orderNumber}.`
        }
      >
        <Link
          href={`/order/${placedOrder.orderNumber}`}
          className={brandButton}
        >
          See your order
        </Link>
      </EmptyState>
    ) : (
      <EmptyCart />
    );
  }

  const isDelivery = fulfillment === "DELIVERY";
  const isCash = paymentMethod === "CASH_ON_DELIVERY";
  const promoError =
    errors.promoCode ??
    (isCurrent ? (quote?.promoError ?? undefined) : undefined);

  function clearError(name: OrderField) {
    if (errors[name]) setErrors({ ...errors, [name]: undefined });
  }

  function applyPromo() {
    clearError("promoCode");
    setPromoCode(promoInput.trim().toUpperCase());
  }

  async function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || !lines) return;
    const data = new FormData(event.currentTarget);
    const text = (name: OrderField) => String(data.get(name) ?? "");
    const order: Omit<OrderFormInput, "checkoutId"> = {
      lines,
      fulfillment,
      zoneId: isDelivery ? zoneId : undefined,
      address: isDelivery ? text("address") : undefined,
      name: text("name"),
      phone: text("phone"),
      notes: text("notes"),
      promoCode: promoInput,
      marketingOptIn: data.has("marketingOptIn"),
      paymentMethod,
    };

    const details = JSON.stringify(order);
    if (lastTry.current?.details !== details) {
      lastTry.current = { details, checkoutId: newCheckoutId() };
    }

    setSending(true);
    setMessage(null);
    setCartChanged(false);
    setErrors({});
    try {
      const result = await placeOrder({
        ...order,
        checkoutId: lastTry.current.checkoutId,
      });
      if (result.ok) {
        // Next.js keeps this page in memory, so reset it for the next order.
        lastTry.current = null;
        setPromoInput("");
        setPromoCode("");
        setPlacedOrder(result);
        cart.clear();
        if (result.payUrl) window.location.assign(result.payUrl);
        else router.replace(`/order/${result.orderNumber}`);
        return;
      }
      setMessage(result.message);
      setErrors(result.errors);
      setCartChanged(result.cartChanged ?? false);
      refresh();
      const first = Object.keys(result.errors)[0];
      const control = first && form.current?.elements.namedItem(first);
      if (control instanceof HTMLElement) control.focus();
    } catch {
      setMessage(
        "We couldn't send your order. Please check your internet and try again. Don't worry, you won't order twice.",
      );
    } finally {
      setSending(false);
    }
  }

  const invalid = (name: OrderField) => ({
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });

  return (
    <form ref={form} onSubmit={onSubmit} noValidate className="space-y-4">
      <section aria-labelledby="details" className={card}>
        <h2 id="details" className={cardTitle}>
          Your details
        </h2>
        <div>
          <label htmlFor="name" className={labelClass}>
            Full name
          </label>
          <input
            id="name"
            name="name"
            autoComplete="name"
            maxLength={80}
            required
            onChange={() => clearError("name")}
            {...invalid("name")}
            className={`${field} mt-1`}
          />
          <ErrorText id="name-error" message={errors.name} />
        </div>
        <div>
          <label htmlFor="phone" className={labelClass}>
            Phone number
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="024 123 4567"
            maxLength={25}
            required
            onChange={() => clearError("phone")}
            {...invalid("phone")}
            className={`${field} mt-1`}
          />
          <ErrorText id="phone-error" message={errors.phone} />
          <p className="mt-1 text-sm text-gray-700">
            We&apos;ll call or WhatsApp this number about your order.
          </p>
        </div>
      </section>

      <section aria-labelledby="fulfillment" className={card}>
        <h2 id="fulfillment" className={cardTitle}>
          Pickup or delivery
        </h2>
        <div
          role="radiogroup"
          aria-labelledby="fulfillment"
          className="space-y-2"
        >
          <label className={choice}>
            <input
              type="radio"
              name="fulfillment"
              value="PICKUP"
              checked={!isDelivery}
              onChange={() => setFulfillment("PICKUP")}
              className={radio}
            />
            <span>
              <span className="font-medium">Pick up (free)</span>
              <span className="block text-sm text-gray-700">
                {pickupAddress}
              </span>
            </span>
          </label>
          {zones.length > 0 && (
            <label className={choice}>
              <input
                type="radio"
                name="fulfillment"
                value="DELIVERY"
                checked={isDelivery}
                onChange={() => setFulfillment("DELIVERY")}
                className={radio}
              />
              <span>
                <span className="font-medium">Delivery</span>
                <span className="block text-sm text-gray-700">
                  {zones[0].fee === 0
                    ? "Free in some areas"
                    : `From ${formatGHS(zones[0].fee)}, depending on your area`}
                </span>
              </span>
            </label>
          )}
        </div>

        {isDelivery && (
          <>
            <div>
              <label htmlFor="zoneId" className={labelClass}>
                Your area
              </label>
              <select
                id="zoneId"
                name="zoneId"
                value={zoneId}
                required
                onChange={(e) => {
                  setZoneId(e.target.value);
                  clearError("zoneId");
                }}
                {...invalid("zoneId")}
                className={`${field} mt-1`}
              >
                <option value="">Choose your area</option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.fee === 0 ? "Free" : formatGHS(z.fee)} · {z.name}
                  </option>
                ))}
              </select>
              <ErrorText id="zoneId-error" message={errors.zoneId} />
            </div>
            <div>
              <label htmlFor="address" className={labelClass}>
                Address or landmark
              </label>
              <textarea
                id="address"
                name="address"
                rows={2}
                autoComplete="street-address"
                maxLength={300}
                required
                placeholder="House number, street, or a place nearby"
                onChange={() => clearError("address")}
                {...invalid("address")}
                className={`${field} mt-1 py-2`}
              />
              <ErrorText id="address-error" message={errors.address} />
            </div>
          </>
        )}

        <div>
          <label htmlFor="notes" className={labelClass}>
            Notes (optional)
          </label>
          <textarea
            id="notes"
            name="notes"
            rows={2}
            maxLength={500}
            placeholder="Anything you want us to know"
            onChange={() => clearError("notes")}
            {...invalid("notes")}
            className={`${field} mt-1 py-2`}
          />
          <ErrorText id="notes-error" message={errors.notes} />
        </div>
      </section>

      <section aria-labelledby="payment" className={card}>
        <h2 id="payment" className={cardTitle}>
          Payment
        </h2>
        <div role="radiogroup" aria-labelledby="payment" className="space-y-2">
          <label className={choice}>
            <input
              type="radio"
              name="paymentMethod"
              value="PAYSTACK"
              checked={!isCash}
              onChange={() => setPaymentMethod("PAYSTACK")}
              className={radio}
            />
            <span>
              <span className="font-medium">Pay now (MoMo / card)</span>
              <span className="block text-sm text-gray-700">
                MTN, Telecel or AirtelTigo Money, or a bank card. You&apos;ll
                pay on Paystack&apos;s secure page.
              </span>
            </span>
          </label>
          <label className={choice}>
            <input
              type="radio"
              name="paymentMethod"
              value="CASH_ON_DELIVERY"
              checked={isCash}
              onChange={() => setPaymentMethod("CASH_ON_DELIVERY")}
              className={radio}
            />
            <span>
              <span className="font-medium">
                {isDelivery ? "Pay on delivery" : "Pay at pickup"}
              </span>
              <span className="block text-sm text-gray-700">
                Pay when you get your items. Nothing to pay now.
              </span>
            </span>
          </label>
        </div>
      </section>

      <section aria-labelledby="summary" className={card}>
        <h2 id="summary" className={cardTitle}>
          Order summary
        </h2>

        <div>
          <label htmlFor="promoCode" className={labelClass}>
            Promo code (optional)
          </label>
          <div className="mt-1 flex gap-2">
            <input
              id="promoCode"
              name="promoCode"
              value={promoInput}
              autoComplete="off"
              autoCapitalize="characters"
              maxLength={40}
              onChange={(e) => {
                setPromoInput(e.target.value);
                clearError("promoCode");
                // Emptying the box removes the code.
                if (!e.target.value.trim()) setPromoCode("");
              }}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault(); // Apply the code, don't send the order.
                applyPromo();
              }}
              aria-invalid={promoError ? true : undefined}
              aria-describedby={promoError ? "promoCode-error" : undefined}
              className={`${field} uppercase`}
            />
            <button
              type="button"
              onClick={applyPromo}
              className={outlineButton}
            >
              Apply
            </button>
          </div>
          <div role="status">
            <ErrorText id="promoCode-error" message={promoError} />
            {isCurrent && quote?.promoCode && (
              <p className="mt-1 text-sm font-medium text-green-800">
                {quote.promoCode} applied.
              </p>
            )}
          </div>
        </div>

        {failed && <QuoteFailed onRetry={refresh} />}
        {!quote && !failed && <CartSkeleton />}
        {quote && (
          <div
            aria-busy={!isCurrent}
            className={`space-y-4 ${isCurrent ? "" : "opacity-50"}`}
          >
            <ul className="space-y-2 text-sm">
              {quote.lines.map((l) => (
                <li key={l.variantId} className="flex justify-between gap-4">
                  <span>
                    {l.quantity} × {l.product?.name ?? "Unavailable item"}
                    {l.product && ` (${l.product.label})`}
                  </span>
                  <span className="shrink-0">
                    {l.issue ? "Not available" : formatGHS(l.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>
            <OrderTotals {...quote} fulfillment={fulfillment} />
          </div>
        )}
        {isCurrent && quote && !quote.canCheckout && !cartChanged && (
          <p className="rounded-lg bg-amber-100 px-3 py-2 text-sm font-medium text-amber-900">
            Some items sold out or don&apos;t have enough left.{" "}
            <Link href="/cart" className="font-semibold underline">
              Check your cart
            </Link>
          </p>
        )}
      </section>

      <label className="flex min-h-11 items-center gap-3 px-1 text-sm">
        <input
          type="checkbox"
          name="marketingOptIn"
          className="size-5 shrink-0 accent-brand"
        />
        Send me offers and new arrivals by SMS (optional)
      </label>

      <p className="text-sm text-gray-700">
        We use your details to handle your order.{" "}
        <Link
          href="/privacy"
          className="inline-block py-3 font-medium text-brand underline underline-offset-4"
        >
          How we use your details
        </Link>
      </p>

      <div role="alert">
        {message && (
          <p className="rounded-lg bg-red-100 px-4 py-3 font-medium text-red-900">
            {message}{" "}
            {cartChanged && (
              <Link href="/cart" className="font-semibold underline">
                Go to your cart
              </Link>
            )}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={sending || !isCurrent || !quote?.canCheckout}
        className={`${ctaButton} w-full`}
      >
        {sending
          ? "Placing your order…"
          : isCurrent || failed
            ? isCash
              ? "Place order"
              : "Continue to payment"
            : "Checking prices…"}
      </button>
    </form>
  );
}
