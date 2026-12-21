"use client";

import { outlineButton } from "@/components/ui/styles";
import { Field, Tick } from "./Field";

export type VariantRow = {
  /** Only for React: new sizes don't have an id yet. */
  key: string;
  id?: string;
  label: string;
  price: string;
  compareAt: string;
  sku: string;
  stock: string;
  isActive: boolean;
  hasOrders: boolean;
};

export function emptyVariant(key: string, like?: VariantRow): VariantRow {
  return {
    key,
    label: "",
    // Most sizes cost the same, so start with the price of the one above.
    price: like?.price ?? "",
    compareAt: like?.compareAt ?? "",
    sku: "",
    stock: "",
    isActive: true,
    hasOrders: false,
  };
}

/** One size or colour in the product form. */
export function VariantFields({
  row,
  savedStock,
  error,
  onChange,
  onRemove,
  onChangeStock,
}: {
  row: VariantRow;
  /** Undefined for a size that isn't saved yet. */
  savedStock: number | undefined;
  error: (name: string) => string | undefined;
  onChange: (values: Partial<VariantRow>) => void;
  /** Missing when it can't be removed. */
  onRemove?: () => void;
  onChangeStock: () => void;
}) {
  const input = (name: "label" | "price" | "compareAt" | "sku" | "stock") => ({
    value: row[name],
    error: error(name),
    autoComplete: "off",
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      onChange({ [name]: e.target.value }),
  });
  // Never hide a mistake in the closed part.
  const mustOpen = Boolean(error("compareAt") || error("sku"));

  return (
    <fieldset className="min-w-0 space-y-3 rounded-xl border border-gray-300 p-3">
      <legend className="px-1 font-medium">{row.label || "New size"}</legend>
      <Field label="Size or colour" maxLength={40} {...input("label")} />
      <div className="grid grid-cols-2 items-start gap-3">
        <Field label="Price (₵)" inputMode="decimal" {...input("price")} />
        {savedStock === undefined ? (
          <Field label="How many?" inputMode="numeric" {...input("stock")} />
        ) : (
          <div>
            <p className="text-sm font-medium">{savedStock} in stock</p>
            <button
              type="button"
              onClick={onChangeStock}
              aria-label={`Change stock of ${row.label}`}
              className={`${outlineButton} mt-1 w-full px-2! text-sm`}
            >
              Change stock
            </button>
          </div>
        )}
      </div>
      <details open={mustOpen || undefined}>
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-brand underline">
          Old price and code (optional)
        </summary>
        <div className="space-y-3">
          <Field
            label="Old price (₵)"
            inputMode="decimal"
            hint="Crossed out in the shop when On sale is ticked."
            {...input("compareAt")}
          />
          <Field label="Your own code (SKU)" maxLength={60} {...input("sku")} />
        </div>
      </details>
      {row.id && (
        <Tick
          label="Show in shop"
          checked={row.isActive}
          onChange={(e) => onChange({ isActive: e.target.checked })}
        />
      )}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${row.label || "this size"}`}
          className="min-h-11 font-semibold text-red-700 underline"
        >
          Remove
        </button>
      )}
    </fieldset>
  );
}
