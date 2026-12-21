import type { Metadata } from "next";
import Link from "next/link";
import { card, outlineButton } from "@/components/ui/styles";
import { requireAdmin } from "@/lib/auth";
import { logOut } from "@/server/actions/admin/session";

export const metadata: Metadata = { title: "More" };

const row =
  "flex min-h-14 items-center justify-between py-2 font-medium hover:text-brand focus-visible:outline-2 focus-visible:outline-brand";

export default async function MorePage() {
  const { name, email } = await requireAdmin();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-brand">More</h1>
      <div className={`${card} divide-y divide-gray-200 py-1`}>
        <Link href="/admin/account" className={row}>
          <span>
            Account
            <span className="block text-sm font-normal text-gray-700">
              Change your name, email or password
            </span>
          </span>
          <span aria-hidden>›</span>
        </Link>
        <a href="/" target="_blank" className={row}>
          <span>
            See the shop
            <span className="block text-sm font-normal text-gray-700">
              Opens what customers see
            </span>
          </span>
          <span aria-hidden>›</span>
        </a>
      </div>
      <form action={logOut} className={`${card} space-y-3`}>
        <p className="wrap-anywhere">
          Logged in as {name} ({email})
        </p>
        <button type="submit" className={`${outlineButton} w-full`}>
          Log out
        </button>
      </form>
    </div>
  );
}
