/** What admin actions send back to the screen. */
export type ActionResult =
  | { ok: true }
  | {
      ok: false;
      message: string;
      /** Messages per field, e.g. { "variants.0.price": "…" }. */
      errors?: Record<string, string>;
    };

export const CHECK_FIELDS = "Please check the details marked in red.";
