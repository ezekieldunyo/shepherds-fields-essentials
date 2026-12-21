"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { card, ctaButton } from "@/components/ui/styles";
import {
  deleteDeliveryArea,
  saveDeliveryArea,
} from "@/server/actions/admin/shop";
import { EditDialog } from "./EditDialog";
import { Field, Tick } from "./Field";

type Zone = {
  id: string;
  name: string;
  /** For a form field, e.g. "15" or "15.50". */
  fee: string;
  /** e.g. "₵15.00" or "Free". */
  feeText: string;
  isActive: boolean;
  hasOrders: boolean;
};

export function ZoneList({ zones }: { zones: Zone[] }) {
  const [editing, setEditing] = useState<Zone | "new" | null>(null);
  const zone = editing === "new" ? null : editing;

  return (
    <>
      <button
        type="button"
        onClick={() => setEditing("new")}
        className={`${ctaButton} w-full`}
      >
        Add an area
      </button>
      {zones.length === 0 ? (
        <EmptyState
          title="No delivery areas yet"
          message="Customers can only choose pickup until you add one."
        />
      ) : (
        <ul className="space-y-3">
          {zones.map((z) => (
            <li key={z.id}>
              <button
                type="button"
                onClick={() => setEditing(z)}
                className={`${card} flex w-full items-center justify-between gap-3 text-left hover:bg-brand-light focus-visible:outline-2 focus-visible:outline-brand`}
              >
                <span className="min-w-0">
                  <span className="font-semibold wrap-anywhere">{z.name}</span>
                  <span className="block">
                    {z.feeText} {!z.isActive && <Badge tone="gray">Off</Badge>}
                  </span>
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
          title={zone ? "Change area" : "Add an area"}
          onClose={() => setEditing(null)}
          onSave={(text) =>
            saveDeliveryArea({
              id: zone?.id,
              name: text("name"),
              fee: text("fee"),
              isActive: text("isActive") === "on",
            })
          }
          remove={
            zone && !zone.hasOrders
              ? {
                  question: `Delete ${zone.name}?`,
                  action: () => deleteDeliveryArea({ id: zone.id }),
                }
              : undefined
          }
        >
          {(errors) => (
            <>
              <Field
                name="name"
                label="Area"
                maxLength={80}
                autoComplete="off"
                defaultValue={zone?.name}
                error={errors.name}
              />
              <Field
                name="fee"
                label="Delivery fee (₵)"
                inputMode="decimal"
                autoComplete="off"
                defaultValue={zone?.fee}
                hint="Enter 0 for free delivery."
                error={errors.fee}
              />
              <Tick
                name="isActive"
                label="Deliver here"
                hint="Untick to hide it at checkout"
                defaultChecked={zone?.isActive ?? true}
              />
            </>
          )}
        </EditDialog>
      )}
    </>
  );
}
