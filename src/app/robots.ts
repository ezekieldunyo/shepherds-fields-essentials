import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // /search isn't listed: crawlers must load it to see its noindex tag.
      disallow: ["/admin", "/api/", "/cart", "/checkout", "/order/"],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
