import type { Metadata } from "next";
import Link from "next/link";
import { card, outlineButton } from "@/components/ui/styles";
import { requireAdmin } from "@/lib/auth";
import { logOut } from "@/server/actions/admin/session";

export const metadata: Metadata = { title: "More" };

const row =
  "flex min-h-14 items-center justify-between py-2 font-medium hover:text-brand focus-visible:outline-2 focus-visible:outline-brand";

const links = [
  {
    href: "/admin/reports",
    title: "Sales reports",
    hint: "Money received, best sellers and what isn't selling",
  },
  {
    href: "/admin/customers",
    title: "Customers",
    hint: "Who orders, how often and how much they spend",
  },
  {
    href: "/admin/promos",
    title: "Promo codes",
    hint: "Give customers a discount",
  },
  {
    href: "/admin/zones",
    title: "Delivery areas",
    hint: "Where you deliver and what it costs",
  },
  {
    href: "/admin/settings",
    title: "Shop settings",
    hint: "Phone numbers, pickup address and low stock",
  },
  {
    href: "/admin/account",
    title: "Account",
    hint: "Change your name, email or password",
  },
];

export default async function MorePage() {
  const { name, email } = await requireAdmin();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-brand">More</h1>
      <div className={`${card} divide-y divide-gray-200 py-1`}>
        {links.map(({ href, title, hint }) => (
          <Link key={href} href={href} className={row}>
            <span>
              {title}
              <span className="block text-sm font-normal text-gray-700">
                {hint}
              </span>
            </span>
            <span aria-hidden>›</span>
          </Link>
        ))}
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
