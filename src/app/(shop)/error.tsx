"use client";

import Link from "next/link";
import { useEffect } from "react";
import { RefreshIcon } from "@/components/shop/icons";
import { EmptyState } from "@/components/ui/EmptyState";
import { brandButton, outlineButton } from "@/components/ui/styles";

export default function ShopError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => console.error(error), [error]);

  return (
    <EmptyState
      heading="h1"
      icon={<RefreshIcon />}
      title="Sorry, something went wrong"
      message="This page didn't open. Please check your internet and try again."
    >
      <button type="button" onClick={() => retry()} className={brandButton}>
        Try again
      </button>
      <Link href="/" className={outlineButton}>
        Go to the home page
      </Link>
    </EmptyState>
  );
}
