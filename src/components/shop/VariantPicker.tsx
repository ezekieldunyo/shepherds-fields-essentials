"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { ctaButton, outlineButton } from "@/components/ui/styles";
import { cart } from "@/lib/cart-store";
import type { ProductVariantData } from "@/lib/catalog";
import { formatGHS } from "@/lib/money";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { CartIcon, WhatsAppIcon } from "./icons";

type Props = {
  productName: string;
  productUrl: string;
  whatsappNumber: string;
  variants: ProductVariantData[];
};

function StockBadge({ variant }: { variant: ProductVariantData }) {
  if (variant.status === "out") return <Badge tone="gray">Out of stock</Badge>;
  if (variant.status === "low")
    return <Badge tone="amber">Only {variant.left} left</Badge>;
  return <Badge tone="green">In stock</Badge>;
}

/** Price, stock, cart and WhatsApp buttons for the chosen variant (C-04 to C-06, C-13). */
export function VariantPicker({
  productName,
  productUrl,
  whatsappNumber,
  variants,
}: Props) {
  const [selectedId, setSelectedId] = useState(
    () => (variants.find((v) => v.status !== "out") ?? variants[0]).id,
  );
  // The page can refresh with a different list, so look the variant up again.
  const selected = variants.find((v) => v.id === selectedId) ?? variants[0];

  const [addedId, setAddedId] = useState<string | null>(null);
  const soldOut = selected.status === "out";

  return (
    <div className="space-y-5">
      <div aria-live="polite" className="flex flex-wrap items-center gap-3">
        <p className="text-2xl font-bold text-brand">
          {formatGHS(selected.price)}
          {selected.was !== null && (
            <>
              {" "}
              <s className="text-base font-normal text-gray-600">
                <span className="sr-only">was </span>
                {formatGHS(selected.was)}
              </s>
            </>
          )}
        </p>
        <StockBadge variant={selected} />
      </div>

      <fieldset>
        <legend className="text-sm font-medium">Choose an option</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {variants.map((v) => {
            const out = v.status === "out";
            return (
              <label
                key={v.id}
                className="relative flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg border border-gray-400 bg-white px-4 text-sm font-medium has-checked:border-brand has-checked:bg-brand has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand has-disabled:cursor-not-allowed has-disabled:border-gray-300 has-disabled:bg-gray-100 has-disabled:text-gray-600 has-disabled:line-through"
              >
                <input
                  type="radio"
                  name="variant"
                  value={v.id}
                  checked={v.id === selected.id && !out}
                  disabled={out}
                  onChange={() => setSelectedId(v.id)}
                  className="sr-only"
                />
                {v.label}
                {out && <span className="sr-only"> (out of stock)</span>}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <button
          type="button"
          disabled={soldOut}
          onClick={() => {
            cart.add(selected.id);
            setAddedId(selected.id);
          }}
          className={`${ctaButton} w-full sm:w-auto`}
        >
          <CartIcon className="size-5" />
          {soldOut ? "Out of stock" : "Add to cart"}
        </button>
        <a
          href={buildWhatsAppLink(whatsappNumber, {
            name: productName,
            variant: selected.label,
            url: productUrl,
          })}
          target="_blank"
          rel="noopener noreferrer"
          className={`${outlineButton} w-full sm:w-auto`}
        >
          <WhatsAppIcon className="size-5" />
          Ask on WhatsApp
        </a>
      </div>

      <div role="status">
        {addedId === selected.id && (
          <p className="flex flex-wrap items-center gap-x-3 rounded-lg bg-green-100 px-4 text-sm font-medium text-green-900">
            Added to your cart.
            <Link
              href="/cart"
              className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
            >
              View cart
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
