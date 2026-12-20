import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Cloudinary does the resizing and AVIF/WebP conversion.
    loader: "custom",
    loaderFile: "./src/lib/cloudinary-loader.ts",
    // A short list of widths keeps Cloudinary usage (and cost) low.
    deviceSizes: [360, 640, 828, 1080, 1280],
    imageSizes: [96, 180, 256],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
