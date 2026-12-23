import type { Metadata } from "next";
import Link from "next/link";
import {
  ClockIcon,
  PhoneIcon,
  PinIcon,
  WhatsAppIcon,
} from "@/components/shop/icons";
import {
  brandButton,
  card,
  cardTitle,
  ctaButton,
  outlineButton,
} from "@/components/ui/styles";
import { getShopSettings } from "@/lib/catalog";
import { formatGhanaPhone } from "@/lib/phone";
import { site, telHref, whatsappChatHref } from "@/lib/site";

export const metadata: Metadata = {
  title: "About and contact",
  description: `Find ${site.name} at ${site.location}. Call or WhatsApp us to order.`,
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const { whatsapp, phones, pickupAddress } = await getShopSettings();
  const mapHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(pickupAddress)}`;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold text-brand">About us</h1>

      <section className={`${card} space-y-3`}>
        <p>
          Akwaaba! {site.name} is a shop in Kasoa. We sell perfumes, body
          splash, shower gels, ladies&apos; bags and unisex sneakers.
        </p>
        <p>
          Our promise is simple: {site.tagline.toLowerCase()}. Order here or on
          WhatsApp, then pick up from our shop or let us deliver to you.
        </p>
        <Link href="/shop" className={ctaButton}>
          Shop now
        </Link>
      </section>

      <section className={`${card} space-y-4`}>
        <h2 className={cardTitle}>Talk to us</h2>
        <a
          href={whatsappChatHref(whatsapp)}
          target="_blank"
          rel="noopener noreferrer"
          className={`${brandButton} w-full`}
        >
          <WhatsAppIcon className="size-5 shrink-0" />
          WhatsApp {formatGhanaPhone(whatsapp)}
        </a>
        <ul className="space-y-3">
          {phones.map((phone) => (
            <li key={phone} className="flex gap-3">
              <a
                href={telHref(phone)}
                className={`${outlineButton} flex-1 px-3`}
              >
                <PhoneIcon className="size-5 shrink-0" />
                {formatGhanaPhone(phone)}
              </a>
              <a
                href={whatsappChatHref(phone)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`WhatsApp ${formatGhanaPhone(phone)}`}
                className={`${outlineButton} px-3`}
              >
                <WhatsAppIcon className="size-5" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${card} space-y-3`}>
        <h2 className={cardTitle}>Visit our shop</h2>
        <p className="flex gap-3">
          <PinIcon className="size-6 shrink-0 text-brand" />
          <span className="wrap-anywhere">{pickupAddress}</span>
        </p>
        <p className="flex gap-3">
          <ClockIcon className="size-6 shrink-0 text-brand" />
          <span>
            <span className="font-medium">Opening hours:</span>{" "}
            {site.openingHours}
          </span>
        </p>
        <a
          href={mapHref}
          target="_blank"
          rel="noopener noreferrer"
          className={outlineButton}
        >
          Open in Google Maps
        </a>
      </section>
    </div>
  );
}
