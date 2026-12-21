"use client";

import { useEffect } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { brandButton } from "@/components/ui/styles";

export default function AdminError({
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
      title="Something went wrong"
      message="We couldn't load this page. Check your internet connection and try again."
    >
      <button type="button" onClick={() => retry()} className={brandButton}>
        Try again
      </button>
    </EmptyState>
  );
}
