"use client";

import { useState } from "react";
import { brandButton, ctaButton, outlineButton } from "@/components/ui/styles";
import { changeStock } from "@/server/actions/admin/products";
import { Dialog } from "./Dialog";
import { Field } from "./Field";
import { ErrorMessage } from "./Message";
import { useAdminAction } from "./useAdminAction";

type Props = {
  variantId: string;
  /** e.g. "Velvet Oud (50ml)" */
  name: string;
  stock: number;
};

const reasons = [
  { kind: "add", label: "I got new stock" },
  { kind: "set", label: "The number is wrong" },
] as const;

/** Changes the stock of one size, with a reason (A-04). */
export function StockDialog({
  variantId,
  name,
  stock,
  onClose,
}: Props & { onClose: () => void }) {
  const { isBusy, message, run } = useAdminAction();
  const [kind, setKind] = useState<"add" | "set">("add");
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");

  const count = /^\d{1,6}$/.test(quantity.trim()) ? Number(quantity) : null;
  const after = count === null ? null : kind === "add" ? stock + count : count;

  return (
    <Dialog title="Change stock" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          run(() => changeStock({ variantId, kind, quantity, note }), onClose);
        }}
      >
        <p>
          {name}: <strong>{stock} in stock</strong>
        </p>
        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-medium">Why?</legend>
          {reasons.map((reason) => (
            <label
              key={reason.kind}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-gray-400 px-3 has-checked:border-brand has-checked:bg-brand-light has-focus-visible:outline-2 has-focus-visible:outline-brand"
            >
              <input
                type="radio"
                name="kind"
                checked={kind === reason.kind}
                onChange={() => setKind(reason.kind)}
                className="size-5 accent-brand"
              />
              {reason.label}
            </label>
          ))}
        </fieldset>
        <Field
          label={
            kind === "add"
              ? "How many are you adding?"
              : "How many do you have now?"
          }
          inputMode="numeric"
          autoComplete="off"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
        />
        <Field
          label="Note (optional)"
          maxLength={200}
          autoComplete="off"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <ErrorMessage>{message}</ErrorMessage>
        <div className="flex flex-col gap-3">
          <button type="submit" disabled={isBusy} className={ctaButton}>
            {isBusy
              ? "Saving…"
              : after === null
                ? "Save"
                : `Save: ${after} in stock`}
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            className={outlineButton}
          >
            Go back
          </button>
        </div>
      </form>
    </Dialog>
  );
}

/** A button that opens the stock dialog, for the dashboard. */
export function StockButton(props: Props) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={`Add stock of ${props.name}`}
        className={`${brandButton} shrink-0 px-4! text-sm`}
      >
        Add stock
      </button>
      {isOpen && <StockDialog {...props} onClose={() => setIsOpen(false)} />}
    </>
  );
}
