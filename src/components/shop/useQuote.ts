"use client";

import { useEffect, useState } from "react";
import type { Quote, QuoteInput } from "@/lib/pricing";
import { getQuote } from "@/server/actions/checkout";

/**
 * Asks the server to price the cart again whenever the input changes. While
 * that runs, `quote` is the previous answer and `isCurrent` is false.
 * Pass null when there is nothing to price.
 */
export function useQuote(input: QuoteInput | null) {
  const key = input && JSON.stringify(input);
  const [result, setResult] = useState<{ key: string; quote: Quote } | null>(
    null,
  );
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    // A short wait, so quick taps on + send one request.
    const timer = setTimeout(async () => {
      try {
        const quote = await getQuote(JSON.parse(key) as QuoteInput);
        if (cancelled) return;
        setResult({ key, quote });
        setFailedKey(null);
      } catch {
        if (!cancelled) setFailedKey(key);
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [key, attempt]);

  return {
    quote: result?.quote ?? null,
    isCurrent: result !== null && result.key === key && failedKey !== key,
    failed: failedKey !== null && failedKey === key,
    refresh: () => {
      setFailedKey(null);
      setAttempt((n) => n + 1);
    },
  };
}
