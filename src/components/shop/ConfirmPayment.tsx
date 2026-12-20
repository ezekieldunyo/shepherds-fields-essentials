"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { brandButton, outlineButton } from "@/components/ui/styles";
import type { PaymentProgress } from "@/lib/payments";
import { checkPayment } from "@/server/actions/payment";
import { PayButton } from "./PayButton";

/** Seconds to wait before each check: about a minute and a half in all. */
const WAITS = [0, 2, 3, 3, 4, 5, 5, 8, 10, 10, 15, 25];

/**
 * Shown when the customer comes back from Paystack. It only asks how the
 * payment is going; the webhook is what marks the order paid.
 */
export function ConfirmPayment({ orderNumber }: { orderNumber: string }) {
  const router = useRouter();
  const [progress, setProgress] = useState<PaymentProgress | null>(null);
  const [stopped, setStopped] = useState(false);
  const orderPage = `/order/${orderNumber}`;

  useEffect(() => {
    let active = true;
    async function poll() {
      for (const seconds of WAITS) {
        await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
        if (!active) return;
        let next: PaymentProgress | null;
        try {
          next = await checkPayment(orderNumber);
        } catch {
          continue; // Bad connection: try again at the next turn.
        }
        if (!active) return;
        // No access on this device: the order page explains what to do.
        if (next === "paid" || next === null) {
          router.replace(orderPage);
          return;
        }
        setProgress(next);
        if (next === "unpaid") return;
      }
      setStopped(true);
    }
    void poll();
    return () => {
      active = false;
    };
  }, [orderNumber, orderPage, router]);

  if (progress === "unpaid") {
    return (
      <EmptyState
        heading="h1"
        title="Your payment didn't go through"
        message={`We didn't receive a payment for order ${orderNumber}. Your order is saved, so you can try again.`}
      >
        <PayButton orderNumber={orderNumber}>Try again</PayButton>
        <Link href={orderPage} className={outlineButton}>
          See your order
        </Link>
      </EmptyState>
    );
  }

  if (stopped) {
    return (
      <EmptyState
        heading="h1"
        title={
          progress === "received"
            ? "We've got your payment"
            : "This is taking longer than usual"
        }
        message={
          progress === "received"
            ? `Order ${orderNumber} will show as paid soon. Please don't pay again.`
            : "If you approved the payment, it will show on your order soon. Please don't pay again yet."
        }
      >
        <Link href={orderPage} className={brandButton}>
          See your order
        </Link>
      </EmptyState>
    );
  }

  return (
    <div role="status">
      <EmptyState
        heading="h1"
        title="Confirming your payment…"
        message={
          progress === "waiting"
            ? "If you're paying with Mobile Money, approve the payment on your phone."
            : "This takes a few seconds. Please keep this page open."
        }
      >
        <span
          aria-hidden
          className="size-8 rounded-full border-4 border-brand-light border-t-brand motion-safe:animate-spin"
        />
      </EmptyState>
    </div>
  );
}
