import Link from "next/link";
import { site } from "@/lib/site";
import { CartLink } from "./CartLink";
import { SearchIcon } from "./icons";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-brand text-white shadow-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3">
        <Link
          href="/"
          className="flex min-h-11 min-w-0 flex-1 flex-col justify-center leading-tight"
        >
          <span className="truncate text-base font-bold">{site.name}</span>
          <span className="truncate text-[11px] text-white/80">
            {site.tagline}
          </span>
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
