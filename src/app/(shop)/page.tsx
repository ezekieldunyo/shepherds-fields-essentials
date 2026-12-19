import { site, whatsappChatHref } from "@/lib/site";
import { WhatsAppIcon } from "@/components/shop/icons";

// Phase 0 placeholder. Phase 2 replaces this with category tiles,
// "New arrivals" and "On sale".
export default function HomePage() {
  return (
    <section className="rounded-2xl bg-white p-6 text-center shadow-sm">
      <h1 className="text-2xl font-bold text-brand">{site.name}</h1>
      <p className="mt-1 text-gray-600">{site.tagline}</p>
      <p className="mt-4 text-sm text-gray-700">
        Perfumes, body splash, shower gels, ladies&apos; bags and sneakers. Our
        online shop is coming soon.
      </p>
      <a
        href={whatsappChatHref(site.whatsapp.e164)}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-cta px-5 font-semibold text-gray-900 hover:bg-orange-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <WhatsAppIcon className="size-5" />
        Order on WhatsApp
      </a>
    </section>
  );
}
