import type { z } from "zod";

/** The first message for each field, e.g. { "variants.0.price": "…" }. */
export function errorsByPath(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    errors[issue.path.join(".")] ??= issue.message;
  }
  return errors;
}
