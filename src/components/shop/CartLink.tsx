"use client";

import Link from "next/link";
import { brandButton } from "@/components/ui/styles";
import { countItems } from "@/lib/cart";
import { useCart } from "@/lib/cart-store";
import { CartIcon } from "./icons";

/** Number of items, or null until the saved cart has been read. */
function useCartCount() {
  const lines = useCart();
  const count = lines && countItems(lines);
  const label =
    count === null
      ? "Cart"
      : `Cart, ${count} ${count === 1 ? "item" : "items"}`;
  return { count, label };
}

/** Header cart icon with the number of items. */
export function CartLink() {
  const { count, label } = useCartCount();

  return (
    <Link
      href="/cart"
      aria-label={label}
      className="relative flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
    >
      <CartIcon className="size-6" />
      {count !== null && (
        <span
          aria-hidden
          className="absolute top-0.5 right-0.5 flex min-w-5 items-center justify-center rounded-full bg-cta px-1 text-xs leading-5 font-semibold text-gray-900"
        >
          {count}
        </span>
      )}
    </Link>
  );
}

/** The home page's cart button, e.g. "Cart (2)". */
export function CartButton() {
  const { count, label } = useCartCount();

  return (
    <Link href="/cart" aria-label={label} className={`${brandButton} shrink-0`}>
      Cart{count !== null && ` (${count})`}
    </Link>
  );
}
