import { afterEach, describe, expect, it, vi } from "vitest";
import { cloudinaryOgImage, cloudinarySrc } from "@/lib/cloudinary";
import cloudinaryLoader from "@/lib/cloudinary-loader";

afterEach(() => vi.unstubAllEnvs());

describe("cloudinarySrc", () => {
  it("builds a URL and keeps folders in the public id", () => {
    vi.stubEnv("CLOUDINARY_CLOUD_NAME", "demo");
    expect(cloudinarySrc("products/my bag/1")).toBe(
      "https://res.cloudinary.com/demo/image/upload/products/my%20bag/1",
    );
  });

  it("returns null when Cloudinary isn't set up, so a placeholder shows", () => {
    vi.stubEnv("CLOUDINARY_CLOUD_NAME", "");
    expect(cloudinarySrc("products/bag")).toBeNull();
    expect(cloudinaryOgImage("products/bag")).toBeNull();
  });
});

describe("cloudinaryLoader", () => {
  const src = "https://res.cloudinary.com/demo/image/upload/products/bag";

  it("asks for the right width in the best format", () => {
    expect(cloudinaryLoader({ src, width: 360 })).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_360/products/bag",
    );
  });

  it("leaves other URLs alone", () => {
    expect(cloudinaryLoader({ src: "/logo.png", width: 360 })).toBe(
      "/logo.png",
    );
  });
});
