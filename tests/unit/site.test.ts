import { describe, expect, it } from "vitest";
import { site, telHref, whatsappChatHref } from "@/lib/site";

describe("site contact links", () => {
  it("builds a wa.me link with digits only", () => {
    expect(whatsappChatHref("+233535522126")).toBe(
      "https://wa.me/233535522126",
    );
  });

  it("builds a tel: link from an E.164 number", () => {
    expect(telHref("+233240146205")).toBe("tel:+233240146205");
  });

  it("stores every shop number in E.164 (+233 and 9 digits)", () => {
    for (const p of [site.whatsapp, ...site.phones]) {
      expect(p.e164).toMatch(/^\+233\d{9}$/);
    }
  });
});
