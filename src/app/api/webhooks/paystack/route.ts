import { after } from "next/server";
import { z } from "zod";
import { notifyOrder } from "@/lib/notifications";
import { confirmPayment } from "@/lib/payments";
import { verifyWebhookSignature } from "@/lib/paystack";

const eventSchema = z.object({
  event: z.string(),
  data: z.object({ reference: z.string().min(1).max(100) }),
});

const reply = (status: number, message: string) =>
  Response.json({ message }, { status });

/**
 * Paystack calls this after a payment. It's the only place an order becomes
 * paid. Any answer other than 200 makes Paystack send the event again later.
 */
export async function POST(request: Request) {
  // The signature covers the exact text, so read it before parsing.
  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature");
  if (!verifyWebhookSignature(rawBody, signature)) {
    return reply(401, "Invalid signature");
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return reply(400, "Invalid JSON");
  }
  const event = eventSchema.safeParse(body);
  // Other events (refunds, transfers…) aren't used yet.
  if (!event.success || event.data.event !== "charge.success") {
    return reply(200, "Ignored");
  }

  const { reference } = event.data.data;
  try {
    const result = await confirmPayment(reference);
    // Only the first webhook for a payment gets these answers, so the customer
    // gets one SMS however often Paystack repeats it.
    if (result === "confirmed" || result === "out-of-stock") {
      const event = result === "confirmed" ? "CONFIRMED" : "PAID_ON_HOLD";
      after(() => notifyOrder({ payments: { some: { reference } } }, event));
    }
    if (result !== "confirmed" && result !== "already") {
      console.warn(`Paystack payment ${reference}: ${result}`);
    }
    return reply(result === "not-successful" ? 503 : 200, result);
  } catch (error) {
    console.error(`Paystack payment ${reference} could not be handled`, error);
    return reply(500, "Try again later");
  }
}
