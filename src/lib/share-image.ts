/**
 * Link preview pictures (WhatsApp, Facebook): 1200×630 JPEGs, small enough for
 * WhatsApp to show. Cloudinary draws the text on the photo from the URL, so a
 * new price is a new URL and an old preview is never reused. Server-only.
 */
import { deliveryUrl } from "./cloudinary";
import { site } from "./site";

const MAX_NAME = 50;

const COLOURS = { brand: "64198b", blush: "ffe4ec", cta: "ffa31a" };

/** Commas, slashes and % have a meaning in the URL, so encode them twice. */
const encodeText = (text: string) =>
  encodeURIComponent(encodeURIComponent(text));

function text(
  value: string,
  { font, colour, place }: { font: string; colour: string; place: string },
): string {
  return `l_text:${font}:${encodeText(value)},co_rgb:${colour},w_500,c_fit/fl_layer_apply,${place}`;
}

/** The photo on the right half; the left half is purple with the shop's name. */
const canvas = [
  "c_fill,g_auto,w_600,h_630",
  `c_pad,g_east,w_1200,h_630,b_rgb:${COLOURS.brand}`,
  text(site.name.replace("'", "’"), {
    font: "Cormorant%20SC_40_bold",
    colour: COLOURS.blush,
    place: "g_north_west,x_50,y_56",
  }),
];

const jpeg = "f_jpg,q_auto";

export function productShareImage(
  publicId: string,
  { name, price }: { name: string; price: string },
): string | null {
  const shortName =
    name.length > MAX_NAME ? `${name.slice(0, MAX_NAME - 1)}…` : name;
  return deliveryUrl(
    publicId,
    [
      ...canvas,
      text(shortName, {
        font: "Poppins_54_bold_line_spacing_-16",
        colour: "ffffff",
        place: "g_west,x_50,y_-10",
      }),
      text(price, {
        font: "Poppins_60_bold",
        colour: COLOURS.cta,
        place: "g_south_west,x_50,y_56",
      }),
      jpeg,
    ].join("/"),
  );
}

/** Four product photos and the tagline. One photo when there aren't four. */
export function homeShareImage(publicIds: string[]): string | null {
  if (publicIds.length === 0) return null;
  const corners = ["x_300,y_0", "x_0,y_0", "x_300,y_315", "x_0,y_315"];
  const photos =
    publicIds.length < corners.length
      ? []
      : corners.map((corner, i) => {
          const layer = publicIds[i].split("/").map(encodeURIComponent);
          return `l_${layer.join(":")},c_fill,g_auto,w_300,h_315/fl_layer_apply,g_north_east,${corner}`;
        });
  return deliveryUrl(
    publicIds[0],
    [
      ...canvas,
      ...photos,
      text(site.tagline, {
        font: "Poppins_60_bold_line_spacing_-16",
        colour: "ffffff",
        place: "g_west,x_50,y_0",
      }),
      text("Kasoa, Ghana", {
        font: "Poppins_38_bold",
        colour: COLOURS.cta,
        place: "g_south_west,x_50,y_56",
      }),
      jpeg,
    ].join("/"),
  );
}
