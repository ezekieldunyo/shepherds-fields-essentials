import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import { site, siteUrl } from "@/lib/site";
import "./globals.css";

// Self-hosted at build time by next/font — no runtime request to Google.
const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${site.name} — ${site.tagline}`,
    template: `%s | ${site.name}`,
  },
  description: `Perfumes, body splash, shower gels, ladies' bags and sneakers in Kasoa. ${site.tagline}.`,
  openGraph: { siteName: site.name, locale: "en_GH", type: "website" },
  appleWebApp: { title: site.shortName },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#64198b",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GH" className={`${poppins.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
