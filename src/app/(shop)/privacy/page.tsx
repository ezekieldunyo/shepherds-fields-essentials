import type { Metadata } from "next";
import { card, cardTitle } from "@/components/ui/styles";
import { getShopSettings } from "@/lib/catalog";
import { formatGhanaPhone } from "@/lib/phone";
import { site, telHref, whatsappChatHref } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy notice",
  description: `How ${site.name} uses and protects your details.`,
  alternates: { canonical: "/privacy" },
};

/** Change this whenever the text below changes. */
const UPDATED = "23 December 2026";

const linkClass =
  "font-medium text-brand underline underline-offset-4 wrap-anywhere";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`${card} space-y-2 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5`}
    >
      <h2 className={cardTitle}>{title}</h2>
      {children}
    </section>
  );
}

export default async function PrivacyPage() {
  const { whatsapp, phones, pickupAddress } = await getShopSettings();
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-brand">Privacy notice</h1>
        <p className="text-sm text-gray-700">Last updated: {UPDATED}</p>
      </div>

      <Section title="In short">
        <p>
          We ask only for what we need to get your order to you. We don&apos;t
          sell your details. We follow Ghana&apos;s Data Protection Act, 2012
          (Act 843).
        </p>
      </Section>

      <Section title="What we collect">
        <ul>
          <li>Your name and phone number, when you order.</li>
          <li>Your area and address or landmark, if you want delivery.</li>
          <li>What you ordered, any note you add, and how you paid.</li>
          <li>
            Your internet (IP) address for a short time, when you track an
            order. It stops people from guessing order numbers.
          </li>
        </ul>
        <p>
          We never see or keep your card details or MoMo PIN. You give those to
          Paystack, not to us.
        </p>
      </Section>

      <Section title="Why we need it">
        <ul>
          <li>To prepare your order, deliver it and take payment.</li>
          <li>To call, text or WhatsApp you about your order.</li>
          <li>To keep records of our sales.</li>
          <li>
            To text you offers, only if you ticked the box at checkout. You can
            tell us to stop at any time.
          </li>
        </ul>
      </Section>

      <Section title="Who helps us">
        <p>We share only what these companies need to do their work for us:</p>
        <ul>
          <li>Paystack takes MoMo and card payments.</li>
          <li>Our SMS company sends text messages about your order.</li>
          <li>Our delivery rider gets your name, number and address.</li>
          <li>
            Website companies keep this site and its records running. Their
            computers may be outside Ghana, for example in the United Kingdom.
          </li>
        </ul>
        <p>
          If you message us on WhatsApp, WhatsApp&apos;s own privacy rules also
          apply. We may also share details when the law says we must.
        </p>
      </Section>

      <Section title="What stays on your phone">
        <p>
          Your cart is saved on your phone. After you order, a small file (a
          cookie) lets you open your order page for 30 days without typing your
          number again. We don&apos;t use cookies for adverts.
        </p>
      </Section>

      <Section title="How long we keep it">
        <p>
          We keep order details for as long as we need them for our sales
          records and to help you with an order. After that, we delete them or
          remove your name from them.
        </p>
      </Section>

      <Section title="Your rights">
        <p>You can ask us to:</p>
        <ul>
          <li>show you the details we have about you</li>
          <li>correct anything that is wrong</li>
          <li>delete details we no longer need</li>
          <li>stop sending you offers</li>
        </ul>
        <p>
          If you are not happy with our answer, you can complain to the{" "}
          <a
            href="https://www.dataprotection.org.gh"
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            Data Protection Commission of Ghana
          </a>
          .
        </p>
      </Section>

      <Section title="Contact us">
        <p>
          {site.name}, {pickupAddress}.
        </p>
        <p>
          WhatsApp{" "}
          <a
            href={whatsappChatHref(whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            {formatGhanaPhone(whatsapp)}
          </a>{" "}
          or call{" "}
          <a href={telHref(phones[0])} className={linkClass}>
            {formatGhanaPhone(phones[0])}
          </a>
          .
        </p>
      </Section>
    </div>
  );
}
