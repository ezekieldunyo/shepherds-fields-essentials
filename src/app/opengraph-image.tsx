import { ImageResponse } from "next/og";
import { getShopSettings } from "@/lib/catalog";
import { site } from "@/lib/site";

// Default share image for every page that doesn't have its own photo.
export const alt = `${site.name}. ${site.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const { pickupAddress } = await getShopSettings();
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 80,
        background: "#5b21b6",
        color: "#ffffff",
      }}
    >
      <div style={{ fontSize: 76, lineHeight: 1.1 }}>{site.name}</div>
      <div style={{ fontSize: 38, marginTop: 28, color: "#fce7f3" }}>
        {site.tagline}
      </div>
      <div
        style={{ width: 160, height: 12, marginTop: 44, background: "#f97316" }}
      />
      <div style={{ fontSize: 30, marginTop: 44 }}>{pickupAddress}</div>
    </div>,
    size,
  );
}
