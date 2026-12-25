/** Shared class names. All controls are at least 44px tall (NF-02). */
export const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

export const ctaButton = `inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-cta px-5 font-semibold text-gray-900 hover:bg-cta-light disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-600 ${focus}`;

export const brandButton = `inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand px-5 font-semibold text-white hover:bg-brand-dark ${focus}`;

export const outlineButton = `inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-brand bg-white px-5 font-semibold text-brand hover:bg-brand-light ${focus}`;

// text-base (16px) stops iOS Safari zooming in when the field is tapped.
export const field = `min-h-11 w-full min-w-0 rounded-lg border border-gray-400 bg-white px-3 text-base ${focus}`;

export const dangerButton = `inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-red-700 bg-white px-5 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 ${focus}`;

export const card = "rounded-2xl bg-white p-4 shadow-sm";
export const cardTitle = "text-lg font-semibold text-brand";
