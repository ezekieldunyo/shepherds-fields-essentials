/**
 * Uploading and deleting product photos. Server-only: signs with the secret.
 *
 * The phone sends each photo straight to Cloudinary, using a signature from
 * here that only works for one photo, for an hour.
 */
import { createHash, randomBytes } from "node:crypto";

/** Cloudinary's signature: the sorted parameters plus the secret, in SHA-1. */
export function signParams(
  params: Record<string, string>,
  secret: string,
): string {
  const text = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash("sha1")
    .update(text + secret)
    .digest("hex");
}

function credentials() {
  const {
    CLOUDINARY_CLOUD_NAME: cloudName,
    CLOUDINARY_API_KEY: apiKey,
    CLOUDINARY_API_SECRET: secret,
  } = process.env;
  if (!cloudName || !apiKey || !secret) {
    throw new Error("Cloudinary isn't set up. See .env.example.");
  }
  return { cloudName, apiKey, secret };
}

const now = () => String(Math.floor(Date.now() / 1000));

export type PhotoUpload = {
  url: string;
  publicId: string;
  /** Send all of these with the photo. */
  fields: Record<string, string>;
};

export function signPhotoUpload(): PhotoUpload {
  const { cloudName, apiKey, secret } = credentials();
  const params = {
    public_id: `products/photos/${randomBytes(12).toString("hex")}`,
    timestamp: now(),
    allowed_formats: "jpg,png,webp,heic,avif",
    transformation: "c_limit,w_2000,h_2000",
  };
  return {
    url: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    publicId: params.public_id,
    fields: {
      ...params,
      api_key: apiKey,
      signature: signParams(params, secret),
    },
  };
}

/** Never throws: a leftover photo is harmless, so a failure is only logged. */
export async function deletePhotos(publicIds: string[]): Promise<void> {
  for (const publicId of publicIds) {
    try {
      const { cloudName, apiKey, secret } = credentials();
      const params = { public_id: publicId, timestamp: now() };
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`,
        {
          method: "POST",
          body: new URLSearchParams({
            ...params,
            api_key: apiKey,
            signature: signParams(params, secret),
          }),
        },
      );
      if (!response.ok) throw new Error(`Cloudinary said ${response.status}`);
    } catch (error) {
      console.error(`Photo not deleted: ${publicId}`, error);
    }
  }
}
