import type { Metadata } from "next";
import { CheckoutForm } from "@/components/shop/CheckoutForm";
import { getDeliveryZones, getShopSettings } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default async function CheckoutPage() {
  const [zones, { pickupAddress }] = await Promise.all([
    getDeliveryZones(),
    getShopSettings(),
  ]);
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold text-brand">Checkout</h1>
      <CheckoutForm zones={zones} pickupAddress={pickupAddress} />
    </div>
  );
}
