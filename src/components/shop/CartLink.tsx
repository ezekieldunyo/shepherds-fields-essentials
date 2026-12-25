"use client";

import Link from "next/link";
import { countItems } from "@/lib/cart";
import { useCart } from "@/lib/cart-store";
import { CartIcon } from "./icons";

const tones = {
  /** On the purple header. */
  light: "hover:bg-white/10 focus-visible:outline-white",
  /** On the home page's pink background. */
  brand: "text-brand hover:bg-white focus-visible:outline-brand",
};

/** Header cart icon with the number of items. */
export function CartLink({ tone = "light" }: { tone?: keyof typeof tones }) {
  const lines = useCart();
  const count = lines && countItems(lines);

  return (
    <Link
      href="/cart"
      aria-label={
        count === null
          ? "Cart"
          : `Cart, ${count} ${count === 1 ? "item" : "items"}`
      }
      className={`relative flex size-11 shrink-0 items-center justify-center rounded-full focus-visible:outline-2 ${tones[tone]}`}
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
