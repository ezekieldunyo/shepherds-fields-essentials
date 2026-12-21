"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import type { ActionResult } from "@/server/actions/admin/result";

/** Runs a server action, with a "busy" flag and any message to show. */
export function useAdminAction() {
  const [isBusy, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function run(action: () => Promise<ActionResult>, onDone?: () => void) {
    if (isBusy) return;
    setMessage(null);
    setErrors({});
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) onDone?.();
        else {
          setMessage(result.message);
          setErrors(result.errors ?? {});
        }
      } catch (error) {
        unstable_rethrow(error); // Being sent to the login page isn't a failure.
        setMessage(
          "That didn't work. Check your internet connection, then try again.",
        );
      }
    });
  }

  /** Call when a field changes, so a fixed mistake stops showing in red. */
  function clearError(...names: string[]) {
    if (!names.some((name) => errors[name])) return;
    setErrors(
      Object.fromEntries(
        Object.entries(errors).filter(([name]) => !names.includes(name)),
      ),
    );
  }

  return { isBusy, message, errors, run, clearError };
}
