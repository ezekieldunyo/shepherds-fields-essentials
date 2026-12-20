import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { verifyTransaction, verifyWebhookSignature } from "@/lib/paystack";

const KEY = "sk_test_unit";
const body = '{"event":"charge.success","data":{"reference":"SFE-1"}}';
const signature = createHmac("sha512", KEY).update(body).digest("hex");

describe("verifyWebhookSignature", () => {
  it("accepts the body signed with our key", () => {
    expect(verifyWebhookSignature(body, signature, KEY)).toBe(true);
  });

  it("rejects a changed body, even by one space", () => {
    expect(verifyWebhookSignature(`${body} `, signature, KEY)).toBe(false);
  });

  it("rejects a signature made with another key", () => {
    const forged = createHmac("sha512", "guess").update(body).digest("hex");
    expect(verifyWebhookSignature(body, forged, KEY)).toBe(false);
  });

  it.each([null, "", "abc", "é".repeat(64), "0".repeat(128)])(
    "rejects a missing or broken signature (%s)",
    (value) => {
      expect(verifyWebhookSignature(body, value, KEY)).toBe(false);
    },
  );
});

describe("verifyTransaction", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("drops card and customer details so they're never stored", async () => {
    vi.stubEnv("PAYSTACK_SECRET_KEY", KEY);
    const data = {
      id: 1,
      domain: "test",
      status: "success",
      reference: "SFE-1",
      amount: 1000,
      currency: "GHS",
      channel: "card",
      paid_at: null,
      gateway_response: "Successful",
    };
    const fetchMock = vi.fn(async () =>
      Response.json({
        status: true,
        data: {
          ...data,
          authorization: { last4: "4081", authorization_code: "AUTH_x" },
          customer: { email: "a@example.com" },
        },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    expect(await verifyTransaction("SFE-1")).toEqual(data);
  });

  it("throws when Paystack answers with an error", async () => {
    vi.stubEnv("PAYSTACK_SECRET_KEY", KEY);
    vi.stubGlobal("fetch", async () =>
      Response.json({ status: false, message: "Not found" }, { status: 400 }),
    );
    await expect(verifyTransaction("nope")).rejects.toThrow("Not found");
  });
});
