import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchIcon } from "./icons";
import { brandButton, outlineButton } from "@/components/ui/styles";

export function NotFoundMessage() {
  return (
    <EmptyState
      icon={<SearchIcon />}
      heading="h1"
      title="Sorry, we can't find that page"
      message="The link may be old, or the item is sold out for good. We have plenty more for you to see."
    >
      <Link href="/shop" className={brandButton}>
        See all products
      </Link>
      <Link href="/search" className={outlineButton}>
        Search products
      </Link>
    </EmptyState>
  );
}
