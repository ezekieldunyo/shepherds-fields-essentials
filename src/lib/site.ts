/**
 * Static shop details used by the layout.
 * Phase 7 (A-14) moves contact numbers, WhatsApp and pickup address into
 * the `Setting` table so the owner can edit them; until then they live here.
 * Phone numbers are E.164 (+233…).
 */

export type ShopPhone = { e164: string; display: string };

export const site = {
  name: "Shepherd's Fields Essentials",
  shortName: "Shepherd's Fields",
  tagline: "Quality goods at affordable prices",
  location: "CP Top Hill, Kasoa, Ghana",
  whatsapp: {
    e164: "+233535522126",
    display: "053 552 2126",
  } satisfies ShopPhone,
  phones: [
    { e164: "+233206558271", display: "020 655 8271" },
    { e164: "+233240146205", display: "024 014 6205" },
  ] satisfies ShopPhone[],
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
