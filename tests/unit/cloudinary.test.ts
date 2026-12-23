import { afterEach, describe, expect, it, vi } from "vitest";
import { cloudinarySrc } from "@/lib/cloudinary";
import cloudinaryLoader from "@/lib/cloudinary-loader";
import { homeShareImage, productShareImage } from "@/lib/share-image";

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
    expect(
      productShareImage("products/bag", { name: "Bag", price: "₵10.00" }),
    ).toBeNull();
  });
});

describe("share images", () => {
  it("puts the name and price on the photo, safely encoded", () => {
    vi.stubEnv("CLOUDINARY_CLOUD_NAME", "demo");
    const url = productShareImage("products/gel/1", {
      name: "Mango, 50% / Papaya",
      price: "From ₵1,190.00",
    })!;
    expect(url).toContain("Mango%252C%252050%2525%2520%252F%2520Papaya");
    expect(url).toContain("From%2520%25E2%2582%25B51%252C190.00");
    expect(url.endsWith("/products/gel/1")).toBe(true);
  });

  it("shortens very long names", () => {
    vi.stubEnv("CLOUDINARY_CLOUD_NAME", "demo");
    const url = productShareImage("a", { name: "x".repeat(80), price: "₵1" })!;
    expect(url).toContain(`${"x".repeat(49)}%25E2%2580%25A6,`);
  });

  it("shows four photos on the home page, or one when there are fewer", () => {
    vi.stubEnv("CLOUDINARY_CLOUD_NAME", "demo");
    expect(homeShareImage([])).toBeNull();
    expect(homeShareImage(["a/1", "a/2"])).not.toContain("l_a");
    expect(homeShareImage(["a/1", "a/2", "a/3", "a/4"])).toContain("l_a:4,");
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
