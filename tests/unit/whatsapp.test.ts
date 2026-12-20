import { describe, expect, it } from "vitest";
import { buildWhatsAppLink } from "@/lib/whatsapp";

const url = "https://shop.example/p/velvet-oud";

const textOf = (link: string) => new URL(link).searchParams.get("text");

describe("buildWhatsAppLink", () => {
  it("links to the shop's number with digits only", () => {
    const link = buildWhatsAppLink("+233535522126", { name: "Oud", url });
    expect(link).toMatch(/^https:\/\/wa\.me\/233535522126\?text=/);
  });

  it("prefills the product name, variant and URL", () => {
    const link = buildWhatsAppLink("+233535522126", {
      name: "Velvet Oud",
      variant: "100ml",
      url,
    });
    expect(textOf(link)).toBe(
      `Hello, I'm interested in Velvet Oud (100ml).\n${url}`,
    );
  });

  it("leaves out the brackets when there is no variant", () => {
    const link = buildWhatsAppLink("+233535522126", { name: "Oud", url });
    expect(textOf(link)).toBe(`Hello, I'm interested in Oud.\n${url}`);
  });

  it("encodes characters that would break the link", () => {
    const link = buildWhatsAppLink("+233535522126", {
      name: "Shea & Honey #1",
      url,
    });
    expect(link).toContain("Shea%20%26%20Honey%20%231");
    expect(textOf(link)).toContain("Shea & Honey #1");
  });
});
