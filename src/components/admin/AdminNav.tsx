"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HomeIcon, MoreIcon, OrdersIcon, ProductsIcon } from "./icons";

const items = [
  { href: "/admin", label: "Dashboard", Icon: HomeIcon },
  { href: "/admin/orders", label: "Orders", Icon: OrdersIcon },
  { href: "/admin/products", label: "Products", Icon: ProductsIcon },
  { href: "/admin/more", label: "More", Icon: MoreIcon },
];

/** The current tab. Pages without their own tab are under More. */
function currentTab(pathname: string): string {
  if (pathname === "/admin") return "/admin";
  const match = items.find(
    (item) => item.href !== "/admin" && pathname.startsWith(item.href),
  );
  return match?.href ?? "/admin/more";
}

export function AdminNav() {
  const current = currentTab(usePathname());
  return (
    <nav
      aria-label="Admin"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-2xl grid-cols-4">
        {items.map(({ href, label, Icon }) => {
          const isCurrent = href === current;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={isCurrent ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-xs focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand ${isCurrent ? "font-semibold text-brand" : "text-gray-700"}`}
              >
                <span
                  className={`rounded-full px-4 py-0.5 ${isCurrent ? "bg-brand-light" : ""}`}
                >
                  <Icon className="size-6" />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
