"use client";

import { useState } from "react";
import { ctaButton } from "@/components/ui/styles";
import { payForOrder } from "@/server/actions/payment";

/** Opens Paystack for an order that isn't paid yet. */
export function PayButton({
  orderNumber,
  children,
}: {
  orderNumber: string;
  children: React.ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function pay() {
    setBusy(true);
    setMessage(null);
    try {
      const result = await payForOrder(orderNumber);
      if (result.ok) window.location.assign(result.url);
      else setMessage(result.message);
    } catch {
      setMessage("Check your internet connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={pay}
        disabled={busy}
        className={`${ctaButton} w-full`}
      >
        {busy ? "Opening payment…" : children}
      </button>
      <div role="alert">
        {message && (
          <p className="mt-2 rounded-lg bg-amber-100 px-3 py-2 text-left text-sm font-medium text-amber-900">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
