import type { MetadataRoute } from "next";
import { getCategories, getProductSlugs } from "@/lib/catalog";
import { absoluteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, products] = await Promise.all([
    getCategories(),
    getProductSlugs(),
  ]);
  return [
    { url: absoluteUrl("/") },
    { url: absoluteUrl("/shop") },
    { url: absoluteUrl("/about") },
    { url: absoluteUrl("/track") },
    { url: absoluteUrl("/privacy") },
    ...categories.map(({ slug }) => ({ url: absoluteUrl(`/c/${slug}`) })),
    ...products.map(({ slug, updatedAt }) => ({
      url: absoluteUrl(`/p/${slug}`),
      lastModified: updatedAt,
    })),
  ];
}
