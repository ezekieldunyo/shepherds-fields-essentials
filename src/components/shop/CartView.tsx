"use client";

import Image from "next/image";
import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { brandButton, ctaButton, outlineButton } from "@/components/ui/styles";
import { MAX_QUANTITY } from "@/lib/cart";
import { cart, useCart } from "@/lib/cart-store";
import { formatGHS } from "@/lib/money";
import type { QuoteLine } from "@/lib/pricing";
import { CartIcon } from "./icons";
import { ProductPlaceholder } from "./ProductPlaceholder";
import { useQuote } from "./useQuote";

export function CartSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading your cart"
      className="h-40 rounded-2xl bg-white shadow-sm motion-safe:animate-pulse"
    />
  );
}

export function EmptyCart() {
  return (
    <EmptyState
      icon={<CartIcon />}
      title="Your cart is empty"
      message="When you see something you like, tap “Add to cart” and it will wait for you here."
    >
      <Link href="/shop" className={brandButton}>
        Start shopping
      </Link>
    </EmptyState>
  );
}

export function QuoteFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-2xl bg-amber-100 p-4 text-amber-900">
      <p>
        We couldn&apos;t check today&apos;s prices. Please check your internet
        and try again.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className={`${outlineButton} mt-3`}
      >
        Try again
      </button>
    </div>
  );
}

const stepButton =
  "flex size-11 items-center justify-center text-xl font-semibold text-brand hover:bg-brand-light focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:text-gray-400 disabled:hover:bg-transparent";

const issueText = (line: QuoteLine) => {
  switch (line.issue) {
    case "short":
      return `Only ${line.left} left. Please lower the quantity.`;
    case "out":
      return "Out of stock. Please remove it to continue.";
    case "unavailable":
      return "Please remove it to continue.";
    case null:
      return null;
  }
};

function CartRow({ line, quantity }: { line: QuoteLine; quantity: number }) {
  const { variantId, product, issue, left } = line;
  const title = product
    ? `${product.name}, ${product.label}`
    : "unavailable item";
  const noneLeft = left !== null && quantity >= left;

  return (
    <li className="rounded-2xl bg-white p-3 shadow-sm">
      <div className="flex gap-3">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-lg">
          {product?.image ? (
            <Image
              src={product.image.src}
              alt=""
              fill
              sizes="80px"
              className="object-cover"
            />
          ) : (
            <ProductPlaceholder categorySlug={product?.categorySlug ?? ""} />
          )}
        </div>

        <div className="min-w-0 flex-1">
          {product ? (
            <>
              <h2 className="text-sm leading-snug font-medium">
                <Link
                  href={`/p/${product.slug}`}
                  className="underline-offset-4 hover:underline"
                >
                  {product.name}
                </Link>
              </h2>
              <p className="text-sm text-gray-700">{product.label}</p>
              <p className="mt-1 text-sm">
                {formatGHS(line.unitPrice)} each
                {line.was !== null && (
                  <>
                    {" "}
                    <s className="text-xs text-gray-600">
                      <span className="sr-only">was </span>
                      {formatGHS(line.was)}
                    </s>
                  </>
                )}
              </p>
            </>
          ) : (
            <h2 className="text-sm font-medium">
              This item is no longer available
            </h2>
          )}
        </div>
      </div>

      {issue && (
        <p
          role="alert"
          className="mt-3 rounded-lg bg-amber-100 px-3 py-2 text-sm font-medium text-amber-900"
        >
          {issueText(line)}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        {issue === "short" && left !== null && (
          <button
            type="button"
            onClick={() => cart.setQuantity(variantId, left)}
            className={outlineButton}
          >
            Change to {left}
          </button>
        )}
        {issue === null && (
          <div
            role="group"
            aria-label={`Quantity of ${title}`}
            className="flex items-center overflow-hidden rounded-lg border border-gray-400"
          >
            <button
              type="button"
              aria-label="One less"
              disabled={quantity <= 1}
              onClick={() => cart.setQuantity(variantId, quantity - 1)}
              className={stepButton}
            >
              −
            </button>
            <span aria-live="polite" className="min-w-8 text-center">
              {quantity}
            </span>
            <button
              type="button"
              aria-label="One more"
              disabled={noneLeft || quantity >= MAX_QUANTITY}
              onClick={() => cart.setQuantity(variantId, quantity + 1)}
              className={stepButton}
            >
              +
            </button>
          </div>
        )}
        <button
          type="button"
          aria-label={`Remove ${title}`}
          onClick={() => cart.remove(variantId)}
          className="min-h-11 px-2 text-sm font-medium text-gray-700 underline underline-offset-4 hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-brand"
        >
          Remove
        </button>
        {issue === null && (
          <p className="ml-auto font-semibold text-brand">
            {formatGHS(line.unitPrice * quantity)}
          </p>
        )}
      </div>
      {issue === null && noneLeft && (
        <p className="mt-2 text-sm text-gray-700">
          {left === 1 ? "This is the last one." : `Only ${left} left.`}
        </p>
      )}
    </li>
  );
}

/** Cart lines with the server's current prices and stock (C-06). */
export function CartView() {
  const lines = useCart();
  const { quote, isCurrent, failed, refresh } = useQuote(
    lines?.length ? { lines, fulfillment: "PICKUP" } : null,
  );

  if (lines === null) return <CartSkeleton />;
  if (lines.length === 0) return <EmptyCart />;

  const priced = new Map(quote?.lines.map((l) => [l.variantId, l]));
  // After an item is added elsewhere, wait until every line has a price.
  const ready = lines.every((l) => priced.has(l.variantId));

  return (
    <div className="space-y-4">
      {failed && <QuoteFailed onRetry={refresh} />}
      {!ready && !failed && <CartSkeleton />}
      {ready && (
        <>
          <ul className="space-y-3">
            {lines.map(({ variantId, quantity }) => (
              <CartRow
                key={variantId}
                line={priced.get(variantId)!}
                quantity={quantity}
              />
            ))}
          </ul>

          <section
            aria-label="Cart total"
            className="space-y-4 rounded-2xl bg-white p-4 shadow-sm"
          >
            <p className="flex items-baseline justify-between text-lg font-semibold">
              Subtotal
              <span aria-live="polite" className="text-brand">
                {isCurrent && quote ? formatGHS(quote.subtotal) : "…"}
              </span>
            </p>
            <p className="text-sm text-gray-700">
              You can choose delivery and add a promo code on the next page.
            </p>
            {isCurrent && quote && !quote.canCheckout && (
              <p className="text-sm font-medium text-amber-900">
                Please fix the items marked above, then you can go on.
              </p>
            )}
            {isCurrent && quote?.canCheckout ? (
              <Link href="/checkout" className={`${ctaButton} w-full`}>
                Go to checkout
              </Link>
            ) : (
              <button type="button" disabled className={`${ctaButton} w-full`}>
                {isCurrent || failed ? "Go to checkout" : "Checking prices…"}
              </button>
            )}
          </section>
        </>
      )}
    </div>
  );
}
