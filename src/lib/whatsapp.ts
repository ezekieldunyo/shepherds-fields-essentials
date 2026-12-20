import { whatsappChatHref } from "./site";

export type WhatsAppProduct = {
  name: string;
  /** Variant label, e.g. "100ml" or "EU 42". */
  variant?: string;
  /** Absolute product URL. */
  url: string;
};

/**
 * WhatsApp click-to-chat link with a prefilled question about a product
 * (C-13). `phone` is the shop's number in E.164.
 */
export function buildWhatsAppLink(
  phone: string,
  { name, variant, url }: WhatsAppProduct,
): string {
  const item = variant ? `${name} (${variant})` : name;
  const message = `Hello, I'm interested in ${item}.\n${url}`;
  return `${whatsappChatHref(phone)}?text=${encodeURIComponent(message)}`;
}
