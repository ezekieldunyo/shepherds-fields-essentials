import type { ImageLoaderProps } from "next/image";

const MARKER = "/image/upload/";

/**
 * Global `next/image` loader (see next.config.ts). Cloudinary resizes each
 * image and picks the format: f_auto serves AVIF or WebP when the browser
 * supports it. Other URLs are returned unchanged.
 */
export default function cloudinaryLoader({
  src,
  width,
  quality,
}: ImageLoaderProps): string {
  if (!src.startsWith("https://res.cloudinary.com/")) return src;
  const transforms = `f_auto,q_${quality ?? "auto"},c_limit,w_${width}`;
  return src.replace(MARKER, `${MARKER}${transforms}/`);
}
