/**
 * Cloudinary delivery URLs. Server-only: reads CLOUDINARY_CLOUD_NAME.
 *
 * `cloudinarySrc` gives the plain URL of an image; `next/image` then runs it
 * through `cloudinary-loader.ts`, which adds the size and format per screen.
 */
const UPLOAD_PATH = "/image/upload/";

function deliveryUrl(publicId: string, transforms?: string): string | null {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  if (!cloudName || !publicId) return null;
  // Public ids may contain folders: encode each part but keep the slashes.
  const id = publicId.split("/").map(encodeURIComponent).join("/");
  const prefix = transforms ? `${transforms}/` : "";
  return `https://res.cloudinary.com/${cloudName}${UPLOAD_PATH}${prefix}${id}`;
}

/** Image URL for `next/image`, or null when Cloudinary isn't configured. */
export function cloudinarySrc(publicId: string): string | null {
  return deliveryUrl(publicId);
}

/** 1200×630 JPEG for link previews (WhatsApp, Facebook). */
export function cloudinaryOgImage(publicId: string): string | null {
  return deliveryUrl(publicId, "f_jpg,q_auto,c_fill,g_auto,w_1200,h_630");
}
