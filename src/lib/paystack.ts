/** Paystack API calls (test or live, depending on the key). Server-only. */
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const API = "https://api.paystack.co";
const TIMEOUT_MS = 10_000;

function secretKey(): string {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) {
    throw new Error(
      "PAYSTACK_SECRET_KEY is not set. Add it to .env (see .env.example).",
    );
  }
  return key;
}

async function call(path: string, body?: object) {
  const response = await fetch(`${API}${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${secretKey()}`,
      "Content-Type": "application/json",
    },
    body: body && JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const json: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const reason = z.object({ message: z.string() }).safeParse(json);
    throw new Error(
      `Paystack ${path} failed (${response.status}): ${reason.data?.message ?? "no message"}`,
    );
  }
  return json;
}

const initializeResponse = z.object({
  status: z.literal(true),
  data: z.object({ authorization_url: z.url() }),
});

/** Starts a payment. Returns the Paystack page to send the customer to. */
export async function initializeTransaction(input: {
  /** Pesewas. */
  amount: number;
  reference: string;
  email: string;
  orderId: string;
  orderNumber: string;
  /** Where Paystack sends the customer after paying or cancelling. */
  returnUrl: string;
}): Promise<string> {
  const json = await call("/transaction/initialize", {
    amount: input.amount,
    currency: "GHS",
    reference: input.reference,
    email: input.email,
    channels: ["mobile_money", "card"],
    callback_url: input.returnUrl,
    metadata: {
      orderId: input.orderId,
      cancel_action: input.returnUrl,
      // Shown on the payment in the Paystack dashboard.
      custom_fields: [
        {
          display_name: "Order number",
          variable_name: "order_number",
          value: input.orderNumber,
        },
      ],
    },
  });
  return initializeResponse.parse(json).data.authorization_url;
}

/**
 * Only these fields are read. Paystack also sends card and MoMo details, which
 * we must never store, and z.object drops them here.
 */
const verifyResponse = z.object({
  status: z.literal(true),
  data: z.object({
    id: z.number(),
    domain: z.string(),
    // "success", "failed", "abandoned", "ongoing", "pending"…
    status: z.string(),
    reference: z.string(),
    amount: z.number().int(),
    currency: z.string(),
    channel: z.string().nullish(),
    paid_at: z.string().nullish(),
    gateway_response: z.string().nullish(),
  }),
});

export type PaystackTransaction = z.infer<typeof verifyResponse>["data"];

/** Asks Paystack what really happened to a payment. */
export async function verifyTransaction(
  reference: string,
): Promise<PaystackTransaction> {
  const json = await call(
    `/transaction/verify/${encodeURIComponent(reference)}`,
  );
  return verifyResponse.parse(json).data;
}

/** The signature Paystack puts in `x-paystack-signature`. */
export function signWebhook(rawBody: string, key = secretKey()): string {
  return createHmac("sha512", key).update(rawBody, "utf8").digest("hex");
}

/**
 * True when the webhook really came from Paystack. `rawBody` must be the exact
 * text received, not JSON that was parsed and written out again.
 */
export function verifyWebhookSignature(
  rawBody: string,
  signature: string | null,
  key = secretKey(),
): boolean {
  if (!signature) return false;
  const expected = Buffer.from(signWebhook(rawBody, key));
  const received = Buffer.from(signature);
  return (
    expected.length === received.length && timingSafeEqual(expected, received)
  );
}
