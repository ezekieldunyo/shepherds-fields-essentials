import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { brandButton, outlineButton } from "@/components/ui/styles";

export function NotFoundMessage() {
  return (
    <EmptyState
      heading="h1"
      title="We can't find that page"
      message="The link may be old, or the product is no longer available."
    >
      <Link href="/" className={brandButton}>
        Go to the shop
      </Link>
      <Link href="/search" className={outlineButton}>
        Search products
      </Link>
    </EmptyState>
  );
}
