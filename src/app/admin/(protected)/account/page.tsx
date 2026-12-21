import type { Metadata } from "next";
import { AccountForm } from "@/components/admin/AccountForm";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage({
  searchParams,
}: PageProps<"/admin/account">) {
  const { name, email } = await requireAdmin();
  // Set after a new password. A new value empties the password boxes.
  const { saved } = await searchParams;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-brand">Account</h1>
      <AccountForm
        key={String(saved)}
        name={name}
        email={email}
        justSaved={saved !== undefined}
      />
    </div>
  );
}
