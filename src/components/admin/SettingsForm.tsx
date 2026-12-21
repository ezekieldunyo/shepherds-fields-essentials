"use client";

import { useState, type SyntheticEvent } from "react";
import { brandButton, card, cardTitle } from "@/components/ui/styles";
import { MAX_PHONES } from "@/lib/validation/admin-shop";
import { saveSettings } from "@/server/actions/admin/shop";
import { Field } from "./Field";
import { ErrorMessage, SavedMessage } from "./Message";
import { useAdminAction } from "./useAdminAction";

type Props = {
  whatsapp: string;
  phones: string[];
  pickupAddress: string;
  lowStockThreshold: number;
};

const phoneBox = { type: "tel", autoComplete: "off" } as const;

export function SettingsForm(settings: Props) {
  const [isSaved, setIsSaved] = useState(false);
  const { isBusy, message, errors, run, clearError } = useAdminAction();
  const phoneNames = Array.from(
    { length: MAX_PHONES },
    (_, i) => `phones.${i}`,
  );

  function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "");
    setIsSaved(false);
    run(
      () =>
        saveSettings({
          whatsapp: text("whatsapp"),
          phones: phoneNames.map(text),
          pickupAddress: text("pickupAddress"),
          lowStockThreshold: text("lowStockThreshold"),
        }),
      () => setIsSaved(true),
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      onChange={(e) => {
        const { name } = e.target as Partial<HTMLInputElement>;
        if (name) clearError(name);
        setIsSaved(false);
      }}
      noValidate
      className="space-y-4"
    >
      <section className={`${card} space-y-4`}>
        <h2 className={cardTitle}>Phone numbers</h2>
        <Field
          {...phoneBox}
          name="whatsapp"
          label="WhatsApp for orders"
          defaultValue={settings.whatsapp}
          hint="The WhatsApp buttons in the shop open a chat with this number."
          error={errors.whatsapp}
        />
        {phoneNames.map((name, i) => (
          <Field
            {...phoneBox}
            key={name}
            name={name}
            label={`Call / WhatsApp ${i + 1}${i > 0 ? " (optional)" : ""}`}
            defaultValue={settings.phones[i]}
            error={errors[name]}
          />
        ))}
      </section>

      <section className={`${card} space-y-4`}>
        <h2 className={cardTitle}>Shop</h2>
        <Field
          name="pickupAddress"
          label="Pickup address"
          maxLength={120}
          autoComplete="off"
          defaultValue={settings.pickupAddress}
          hint="Where customers collect orders. It's also at the bottom of every shop page."
          error={errors.pickupAddress}
        />
        <Field
          name="lowStockThreshold"
          label="Low stock number"
          inputMode="numeric"
          autoComplete="off"
          defaultValue={settings.lowStockThreshold}
          hint="When you have this many left or fewer, you see it on the Dashboard and customers see how many are left."
          error={errors.lowStockThreshold}
        />
      </section>

      <ErrorMessage>{message}</ErrorMessage>
      <SavedMessage>
        {isSaved ? "Saved. The shop now shows the new details." : null}
      </SavedMessage>
      <button
        type="submit"
        disabled={isBusy}
        className={`${brandButton} w-full`}
      >
        {isBusy ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}
