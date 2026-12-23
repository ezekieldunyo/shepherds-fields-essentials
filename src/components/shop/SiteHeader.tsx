import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { CartLink } from "./CartLink";
import { SearchIcon } from "./icons";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-brand text-white shadow-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-3">
        <Link
          href="/"
          className="mr-auto flex min-h-11 items-center rounded-md focus-visible:outline-2 focus-visible:outline-white"
        >
          <Logo className="h-12 w-auto" />
        </Link>

        <Link
          href="/search"
          aria-label="Search products"
          className="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
        >
          <SearchIcon className="size-6" />
        </Link>

        <CartLink />
      </div>
    </header>
  );
}
