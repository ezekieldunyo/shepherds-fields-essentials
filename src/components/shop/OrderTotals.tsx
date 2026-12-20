import { formatGHS } from "@/lib/money";

type Props = {
  subtotal: number;
  discount: number;
  promoCode: string | null;
  fulfillment: "PICKUP" | "DELIVERY";
  /** Null until the customer picks an area. */
  deliveryFee: number | null;
  total: number;
};

const row = "flex items-baseline justify-between gap-4";

function feeText(fee: number | null): string {
  if (fee === null) return "Choose your area";
  return fee === 0 ? "Free" : formatGHS(fee);
}

/** Subtotal, discount, delivery and total, for checkout and the order page. */
export function OrderTotals({
  subtotal,
  discount,
  promoCode,
  fulfillment,
  deliveryFee,
  total,
}: Props) {
  return (
    <dl className="space-y-2">
      <div className={row}>
        <dt>Subtotal</dt>
        <dd>{formatGHS(subtotal)}</dd>
      </div>
      {discount > 0 && (
        <div className={`${row} text-green-800`}>
          <dt>Discount{promoCode && ` (${promoCode})`}</dt>
          <dd>{formatGHS(-discount)}</dd>
        </div>
      )}
      <div className={row}>
        <dt>{fulfillment === "PICKUP" ? "Pickup" : "Delivery"}</dt>
        <dd>{feeText(deliveryFee)}</dd>
      </div>
      <div
        className={`${row} border-t border-gray-200 pt-2 text-lg font-semibold`}
      >
        <dt>{deliveryFee === null ? "Total before delivery" : "Total"}</dt>
        <dd className="text-brand">{formatGHS(total)}</dd>
      </div>
    </dl>
  );
}
