import Image from "next/image";
import Link from "next/link";
import { focus } from "@/components/ui/styles";
import { site } from "@/lib/site";
import { CartLink } from "./CartLink";
import { SearchIcon } from "./icons";

export function HomeHeader() {
  return (
    <header className="mx-auto flex w-full max-w-[1120px] items-center gap-2 px-5 py-3.5">
      <Link href="/" className={`mr-auto rounded-md ${focus}`}>
        <Image
          src="/logo.svg"
          alt={site.name}
          width={140}
          height={46}
          unoptimized
          loading="eager"
          className="h-[46px] w-auto"
        />
      </Link>
      <Link
        href="/search"
        aria-label="Search products"
        className={`flex size-11 shrink-0 items-center justify-center rounded-full text-brand hover:bg-white ${focus}`}
      >
        <SearchIcon className="size-6" />
      </Link>
      <CartLink tone="brand" />
    </header>
  );
}
