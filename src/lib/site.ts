/**
 * Fixed shop details. The owner can change the numbers and the location in
 * the admin, so pages read those with `getShopSettings()`. The ones here are
 * only for the seed, and for when a setting is missing.
 * Phone numbers are E.164 (+233…).
 */

export const site = {
  name: "Shepherd's Fields Essentials",
  shortName: "Shepherd's Fields",
  tagline: "Quality goods at affordable prices",
  location: "CP Top Hill, Kasoa, Ghana",
  /** Placeholder: put the real hours here, e.g. "Mon to Sat, 8 am to 6 pm". */
  openingHours: "Please call or WhatsApp us before you come.",
  whatsapp: "+233535522126",
  phones: ["+233206558271", "+233240146205"],
} as const;

/** `tel:` link for an E.164 number. */
export function telHref(e164: string): string {
  return `tel:${e164}`;
}

/** WhatsApp click-to-chat link (no message). wa.me wants digits only. */
export function whatsappChatHref(e164: string): string {
  return `https://wa.me/${e164.replace(/\D/g, "")}`;
}

/**
 * Public site origin without a trailing slash, for absolute URLs (canonical
 * links, sitemap, WhatsApp messages). Set NEXT_PUBLIC_SITE_URL in production.
 */
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
).replace(/\/+$/, "");

export function absoluteUrl(path: string): string {
  return `${siteUrl}${path}`;
}
