import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { requireAdmin } from "@/lib/auth";
import { formatGhanaPhone } from "@/lib/phone";
import { readShopSettings } from "@/lib/shop-settings";

export const metadata: Metadata = { title: "Shop settings" };

export default async function SettingsPage() {
  await requireAdmin();
  const settings = await readShopSettings();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-brand">Shop settings</h1>
      <SettingsForm
        whatsapp={formatGhanaPhone(settings.whatsapp)}
        phones={settings.phones.map(formatGhanaPhone)}
        pickupAddress={settings.pickupAddress}
        lowStockThreshold={settings.lowStockThreshold}
      />
    </div>
  );
}
