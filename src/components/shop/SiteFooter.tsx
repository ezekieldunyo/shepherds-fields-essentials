import { site, telHref, whatsappChatHref } from "@/lib/site";
import { PhoneIcon, PinIcon, WhatsAppIcon } from "./icons";

const linkClass =
  "flex min-h-11 items-center gap-3 rounded-md hover:text-white focus-visible:outline-2 focus-visible:outline-white";

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-brand-dark text-white/90">
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-6 text-sm">
        <p className="text-base font-semibold text-white">{site.name}</p>

        <ul className="space-y-1">
          <li className="flex min-h-11 items-center gap-3">
            <PinIcon className="size-5 shrink-0" />
            <span>{site.location}</span>
          </li>
          <li>
            <a
              href={whatsappChatHref(site.whatsapp.e164)}
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              <WhatsAppIcon className="size-5 shrink-0" />
              <span>WhatsApp orders: {site.whatsapp.display}</span>
            </a>
          </li>
          {site.phones.map((p) => (
            <li key={p.e164}>
              <a href={telHref(p.e164)} className={linkClass}>
                <PhoneIcon className="size-5 shrink-0" />
                <span>Call / WhatsApp: {p.display}</span>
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
