import Link from "next/link";
import { getShopSettings } from "@/lib/catalog";
import { formatGhanaPhone } from "@/lib/phone";
import { site, telHref, whatsappChatHref } from "@/lib/site";
import {
  InfoIcon,
  LockIcon,
  PackageIcon,
  PhoneIcon,
  PinIcon,
  WhatsAppIcon,
} from "./icons";

const linkClass =
  "flex min-h-11 items-center gap-3 rounded-md hover:text-white focus-visible:outline-2 focus-visible:outline-white";

export async function SiteFooter() {
  const { whatsapp, phones, pickupAddress } = await getShopSettings();
  return (
    <footer className="mt-auto bg-brand-dark text-white/90">
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-6 text-sm">
        <p className="text-base font-semibold text-white">{site.name}</p>

        <ul className="space-y-1">
          <li>
            <Link href="/track" className={linkClass}>
              <PackageIcon className="size-5 shrink-0" />
              <span>Track your order</span>
            </Link>
          </li>
          <li>
            <Link href="/about" className={linkClass}>
              <InfoIcon className="size-5 shrink-0" />
              <span>About and contact</span>
            </Link>
          </li>
          <li>
            <Link href="/privacy" className={linkClass}>
              <LockIcon className="size-5 shrink-0" />
              <span>Privacy notice</span>
            </Link>
          </li>
          <li className="flex min-h-11 items-center gap-3">
            <PinIcon className="size-5 shrink-0" />
            <span className="wrap-anywhere">{pickupAddress}</span>
          </li>
          <li>
            <a
              href={whatsappChatHref(whatsapp)}
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              <WhatsAppIcon className="size-5 shrink-0" />
              <span>WhatsApp orders: {formatGhanaPhone(whatsapp)}</span>
            </a>
          </li>
          {phones.map((phone) => (
            <li key={phone}>
              <a href={telHref(phone)} className={linkClass}>
                <PhoneIcon className="size-5 shrink-0" />
                <span>Call / WhatsApp: {formatGhanaPhone(phone)}</span>
              </a>
            </li>
          ))}
        </ul>

        <p className="border-t border-white/20 pt-4 text-xs text-white/70">
          © {site.name}. {site.tagline}.
        </p>
      </div>
    </footer>
  );
}
