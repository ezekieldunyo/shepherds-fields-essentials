"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { card, ctaButton } from "@/components/ui/styles";
import { deletePromoCode, savePromoCode } from "@/server/actions/admin/shop";
import { EditDialog } from "./EditDialog";
import { Field, Tick } from "./Field";

type PromoType = "PERCENT" | "FIXED";

type Promo = {
  id: string;
  code: string;
  type: PromoType;
  // As they go in the form's boxes.
  value: string;
  minSpend: string;
  maxUses: string;
  expiresOn: string;
  isActive: boolean;
  hasOrders: boolean;
  /** e.g. ["10% off", "Used 3 of 50 times"] */
  details: string[];
  /** Why customers can't use it, e.g. "Ended". */
  problem: string | null;
};

const types = [
  { type: "PERCENT", label: "Percent off (%)" },
  { type: "FIXED", label: "Cedis off (₵)" },
] as const;

export function PromoList({ promos }: { promos: Promo[] }) {
  const [editing, setEditing] = useState<Promo | "new" | null>(null);
  const [type, setType] = useState<PromoType>("PERCENT");
  const promo = editing === "new" ? null : editing;

  function open(next: Promo | "new") {
    setType(next === "new" ? "PERCENT" : next.type);
    setEditing(next);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => open("new")}
        className={`${ctaButton} w-full`}
      >
        Add a promo code
      </button>
      {promos.length === 0 ? (
        <EmptyState
          title="No promo codes yet"
          message="Add one, then share it with your customers. They type it at checkout."
        />
      ) : (
        <ul className="space-y-3">
          {promos.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => open(p)}
                className={`${card} flex w-full items-center justify-between gap-3 text-left hover:bg-brand-light focus-visible:outline-2 focus-visible:outline-brand`}
              >
                <span className="min-w-0">
                  <span className="mr-2 text-lg font-semibold wrap-anywhere">
                    {p.code}
                  </span>
                  {p.problem ? (
                    <Badge tone="gray">{p.problem}</Badge>
                  ) : (
                    <Badge tone="green">On</Badge>
                  )}
                  {p.details.map((detail) => (
                    <span key={detail} className="block text-sm">
                      {detail}
                    </span>
                  ))}
                </span>
                <span className="shrink-0 font-semibold text-brand underline">
                  Change
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <EditDialog
          title={promo ? "Change promo code" : "Add a promo code"}
          onClose={() => setEditing(null)}
          onSave={(text) =>
            savePromoCode({
              id: promo?.id,
              code: text("code"),
              type,
              value: text("value"),
              minSpend: text("minSpend"),
              maxUses: text("maxUses"),
              expiresOn: text("expiresOn"),
              isActive: text("isActive") === "on",
            })
          }
          remove={
            promo && !promo.hasOrders
              ? {
                  question: `Delete ${promo.code}?`,
                  action: () => deletePromoCode({ id: promo.id }),
                }
              : undefined
          }
        >
          {(errors, clearError) => (
            <>
              <Field
                name="code"
                label="Code"
                maxLength={30}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                defaultValue={promo?.code}
                readOnly={promo?.hasOrders}
                hint={
                  promo?.hasOrders
                    ? "Customers have used this code, so its name can't change."
                    : "What customers type, like XMAS10."
                }
                error={errors.code}
              />
              <fieldset className="space-y-2">
                <legend className="mb-1 text-sm font-medium">Discount</legend>
                {types.map((option) => (
                  <label
                    key={option.type}
                    className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-gray-400 px-3 has-checked:border-brand has-checked:bg-brand-light has-focus-visible:outline-2 has-focus-visible:outline-brand"
                  >
                    <input
                      type="radio"
                      name="type"
                      checked={type === option.type}
                      onChange={() => {
                        setType(option.type);
                        clearError("value"); // It was about the other type.
                      }}
                      className="size-5 accent-brand"
                    />
                    {option.label}
                  </label>
                ))}
              </fieldset>
              <Field
                name="value"
                label={
                  type === "PERCENT" ? "How many percent?" : "How many cedis?"
                }
                inputMode="decimal"
                autoComplete="off"
                defaultValue={promo?.value}
                hint="Taken off the items, not the delivery fee."
                error={errors.value}
              />
              <Field
                name="minSpend"
                label="Customer must spend at least (₵, optional)"
                inputMode="decimal"
                autoComplete="off"
                defaultValue={promo?.minSpend}
                error={errors.minSpend}
              />
              <Field
                name="maxUses"
                label="How many times can it be used? (optional)"
                inputMode="numeric"
                autoComplete="off"
                defaultValue={promo?.maxUses}
                hint="By all customers together. Leave empty for no limit."
                error={errors.maxUses}
              />
              <Field
                name="expiresOn"
                label="Last day (optional)"
                type="date"
                defaultValue={promo?.expiresOn}
                error={errors.expiresOn}
              />
              <Tick
                name="isActive"
                label="Switched on"
                hint="Untick to stop customers using it"
                defaultChecked={promo?.isActive ?? true}
              />
            </>
          )}
        </EditDialog>
      )}
    </>
  );
}
