import Link from "next/link";
import { getShopSettings } from "@/lib/catalog";
import { formatGhanaPhone } from "@/lib/phone";
import { site, telHref, whatsappChatHref } from "@/lib/site";
import { WhatsAppIcon } from "./icons";

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
const linkClass = `inline-flex min-h-11 items-center rounded-md underline-offset-4 hover:underline ${focus}`;

export async function HomeFooter() {
  const { whatsapp, phones, pickupAddress } = await getShopSettings();
  return (
    <footer className="bg-brand px-5 py-8 text-center text-white">
      <p className="wrap-anywhere">
        Shop at {pickupAddress}, or have it delivered. Pay with MoMo, card or
        cash.
      </p>
      <a
        href={whatsappChatHref(whatsapp)}
        target="_blank"
        rel="noopener noreferrer"
        className={`mt-3.5 inline-flex min-h-[50px] items-center gap-2 rounded-full bg-cta px-6.5 font-semibold text-ink hover:bg-cta-light ${focus}`}
      >
        <WhatsAppIcon className="size-5 shrink-0" />
        WhatsApp {formatGhanaPhone(whatsapp)}
      </a>
      <ul className="mt-5 flex flex-wrap justify-center gap-x-6">
        <li>
          <Link href="/shop" className={linkClass}>
            All products
          </Link>
        </li>
        <li>
          <Link href="/track" className={linkClass}>
            Track your order
          </Link>
        </li>
        <li>
          <Link href="/about" className={linkClass}>
            About and contact
          </Link>
        </li>
        <li>
          <Link href="/privacy" className={linkClass}>
            Privacy notice
          </Link>
        </li>
        {phones.map((phone) => (
          <li key={phone}>
            <a href={telHref(phone)} className={linkClass}>
              Call {formatGhanaPhone(phone)}
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-white/80">© {site.name}</p>
    </footer>
  );
}
