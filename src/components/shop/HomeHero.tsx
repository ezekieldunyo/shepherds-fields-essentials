import Image from "next/image";
import Link from "next/link";
import { ctaButton } from "@/components/ui/styles";
import { site, whatsappChatHref } from "@/lib/site";
import { WhatsAppIcon } from "./icons";

/** Banner at the top of the home page, with up to three product photos. */
export function HomeHero({
  photos,
  whatsapp,
}: {
  photos: { src: string; alt: string }[];
  whatsapp: string;
}) {
  return (
    <section className="overflow-hidden rounded-3xl bg-linear-to-tr from-brand to-[#8b2fc0] text-white shadow-sm sm:grid sm:grid-cols-2 sm:items-center">
      <div className="px-5 pt-7 pb-5 sm:px-8 sm:py-12">
        <h1 className="text-3xl leading-tight font-bold sm:text-4xl">
          {site.tagline}
        </h1>
        <p className="mt-3 max-w-md text-white/90">
          Perfumes, body splash, shower gels, ladies&apos; bags and sneakers.
          Come to our shop in Kasoa, or let us bring it to you.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Link href="/shop" className={`${ctaButton} min-h-13 px-8 text-lg`}>
            Shop now
          </Link>
          <a
            href={whatsappChatHref(whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-13 items-center gap-2 rounded-full border border-white/70 px-4 font-semibold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <WhatsAppIcon className="size-5" />
            WhatsApp us
          </a>
        </div>
      </div>

      {photos.length > 0 && (
        <ul className="flex gap-2 px-5 pb-5 sm:gap-3 sm:py-8 sm:pr-8 sm:pl-0">
          {photos.slice(0, 3).map((photo) => (
            <li
              key={photo.src}
              className="relative aspect-3/4 flex-1 overflow-hidden rounded-t-full rounded-b-2xl border-2 border-white/80 bg-brand-light"
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                loading="eager"
                sizes="(min-width: 1152px) 170px, (min-width: 640px) 15vw, 30vw"
                className="object-cover"
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
