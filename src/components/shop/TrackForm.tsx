"use client";

import { unstable_rethrow } from "next/navigation";
import { useActionState, useState } from "react";
import { Field } from "@/components/admin/Field";
import { ErrorMessage } from "@/components/admin/Message";
import { card, ctaButton } from "@/components/ui/styles";
import { trackOrder, type TrackResult } from "@/server/actions/track";

async function track(previous: TrackResult | null, form: FormData) {
  try {
    return await trackOrder(previous, form);
  } catch (error) {
    unstable_rethrow(error); // Going to the order's page isn't a failure.
    return { message: "Check your internet connection and try again." };
  }
}

/** Order number + phone number → the order's page (C-12). */
export function TrackForm({ orderNumber = "" }: { orderNumber?: string }) {
  const [result, action, isBusy] = useActionState(track, null);
  // Kept here because React empties a form after sending it.
  const [number, setNumber] = useState(orderNumber);
  const [phone, setPhone] = useState("");
  const shown = isBusy ? null : result;

  return (
    <form action={action} noValidate className={`${card} space-y-4`}>
      <Field
        name="orderNumber"
        label="Order number"
        placeholder="SFE-24A7K9"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={40}
        required
        value={number}
        onChange={(e) => setNumber(e.target.value)}
        hint="It's in the text message we sent you."
        error={shown?.errors?.orderNumber}
      />
      <Field
        name="phone"
        label="Phone number"
        type="tel"
        placeholder="024 123 4567"
        autoComplete="tel"
        maxLength={25}
        required
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        hint="The one you gave when you ordered."
        error={shown?.errors?.phone}
      />
      <ErrorMessage>{shown?.message ?? null}</ErrorMessage>
      <button type="submit" disabled={isBusy} className={`${ctaButton} w-full`}>
        {isBusy ? "Finding your order…" : "Track order"}
      </button>
    </form>
  );
}
