"use client";

import { useState } from "react";
import {
  brandButton,
  ctaButton,
  dangerButton,
  field,
  outlineButton,
} from "@/components/ui/styles";
import type { NextStatus } from "@/lib/order-rules";
import {
  cancelAnOrder,
  markAsSorted,
  moveOrderTo,
  recordCashPayment,
  recordOrderRefund,
} from "@/server/actions/admin/orders";
import { ConfirmButtons } from "./ConfirmButtons";
import { Dialog } from "./Dialog";
import { Field, Tick } from "./Field";
import { ErrorMessage } from "./Message";
import { useAdminAction } from "./useAdminAction";

const nextLabels: Record<NextStatus, string> = {
  CONFIRMED: "Confirm order",
  READY_FOR_PICKUP: "Ready for pickup",
  OUT_FOR_DELIVERY: "Out for delivery",
  COMPLETED: "Mark as completed",
};

type Props = {
  id: string;
  /** The only status the order can move to now, if any. */
  next: NextStatus | null;
  canRecordCash: boolean;
  canCancel: boolean;
  /** Cancelled, but still has the customer's money. */
  needsRefund: boolean;
  isPaid: boolean;
  paidOnline: boolean;
  /** e.g. "₵150.00" */
  total: string;
};

/** Shows only what can be done with this order now (A-06 to A-08). */
export function OrderActions(props: Props) {
  const { id, next, total, isPaid } = props;
  const { isBusy, message, run } = useAdminAction();
  const [open, setOpen] = useState<"cash" | "cancel" | "refund" | null>(null);
  const [note, setNote] = useState("");
  const [isRefunded, setIsRefunded] = useState(false);

  const close = () => setOpen(null);
  const refundHelp = props.paidOnline
    ? "Give the money back in your Paystack dashboard. This page only keeps a record."
    : "Give the customer their money back. This page only keeps a record.";

  const noteField = (label: string, hint: string) => (
    <Field
      label={label}
      hint={hint}
      render={(shared) => (
        <textarea
          {...shared}
          rows={2}
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className={`${field} mt-1 py-2`}
        />
      )}
    />
  );

  return (
    <div className="space-y-3">
      {!open && <ErrorMessage>{message}</ErrorMessage>}
      {next && (
        <button
          type="button"
          disabled={isBusy}
          onClick={() => run(() => moveOrderTo({ id, to: next }))}
          className={`${ctaButton} w-full`}
        >
          {isBusy && !open ? "Saving…" : nextLabels[next]}
        </button>
      )}
      {props.canRecordCash && (
        <>
          {!next && (
            <p>
              When the customer pays, record it here. Then you can complete it.
            </p>
          )}
          <button
            type="button"
            disabled={isBusy}
            onClick={() => setOpen("cash")}
            className={`${next ? outlineButton : brandButton} w-full disabled:opacity-50`}
          >
            Record cash payment
          </button>
        </>
      )}
      {props.needsRefund && (
        <button
          type="button"
          disabled={isBusy}
          onClick={() => setOpen("refund")}
          className={`${ctaButton} w-full`}
        >
          I&apos;ve refunded the customer
        </button>
      )}
      {props.canCancel && (
        <button
          type="button"
          disabled={isBusy}
          onClick={() => setOpen("cancel")}
          className={`${dangerButton} w-full`}
        >
          Cancel order
        </button>
      )}

      {open === "cash" && (
        <Dialog title="Record cash payment" onClose={close}>
          <p>
            Did the customer pay the full <strong>{total}</strong>? This
            can&apos;t be undone.
          </p>
          <ErrorMessage>{message}</ErrorMessage>
          <ConfirmButtons
            isBusy={isBusy}
            yes={`Yes, I have ${total}`}
            onYes={() => run(() => recordCashPayment({ id }), close)}
            no="Not yet"
            onNo={close}
          />
        </Dialog>
      )}
      {open === "refund" && (
        <Dialog title="Record a refund" onClose={close}>
          <p>{refundHelp}</p>
          {noteField("Refund note (optional)", "For example: sent by MoMo.")}
          <ErrorMessage>{message}</ErrorMessage>
          <ConfirmButtons
            isBusy={isBusy}
            yes="Yes, I've refunded them"
            onYes={() => run(() => recordOrderRefund({ id, note }), close)}
            no="Not yet"
            onNo={close}
          />
        </Dialog>
      )}
      {open === "cancel" && (
        <Dialog title="Cancel this order?" onClose={close}>
          <p>
            The items go back in stock and the customer gets an SMS. This
            can&apos;t be undone.
          </p>
          {isPaid && (
            <>
              <p className="rounded-lg bg-amber-100 px-3 py-2 text-amber-900">
                The customer has paid. {refundHelp}
              </p>
              <Tick
                label="I've already refunded the customer"
                checked={isRefunded}
                onChange={(e) => setIsRefunded(e.target.checked)}
              />
            </>
          )}
          {noteField(
            isPaid ? "Reason and refund note (optional)" : "Reason (optional)",
            "Only you see this.",
          )}
          <ErrorMessage>{message}</ErrorMessage>
          <ConfirmButtons
            isBusy={isBusy}
            isDanger
            yes="Yes, cancel it"
            onYes={() =>
              run(
                () => cancelAnOrder({ id, note, isRefunded }),
                () => {
                  setNote("");
                  close();
                },
              )
            }
            no="Keep the order"
            onNo={close}
          />
        </Dialog>
      )}
    </div>
  );
}

/** Removes the "needs attention" note once the owner has dealt with it. */
export function SortedButton({ id, seen }: { id: string; seen: string }) {
  const { isBusy, message, run } = useAdminAction();
  return (
    <div className="space-y-3">
      <button
        type="button"
        disabled={isBusy}
        onClick={() => run(() => markAsSorted({ id, seen }))}
        className={outlineButton}
      >
        {isBusy ? "Saving…" : "I've sorted this out"}
      </button>
      <ErrorMessage>{message}</ErrorMessage>
    </div>
  );
}
