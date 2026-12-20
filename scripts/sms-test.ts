/**
 * Sends (or prints, with SMS_PROVIDER=console) the SMS for an order event to
 * the order's own customer. Doesn't change the order. See README → "SMS".
 *
 *   npm run sms:test -- <order number> <event>
 */
import type { OrderEvent } from "../src/lib/notifications";

process.loadEnvFile(".env");

const EVENTS: Record<string, OrderEvent> = {
  received: "RECEIVED",
  paid: "CONFIRMED",
  "on-hold": "PAID_ON_HOLD",
  delivery: "OUT_FOR_DELIVERY",
  ready: "READY_FOR_PICKUP",
  completed: "COMPLETED",
  cancelled: "CANCELLED",
};

async function main() {
  const [orderNumber, name] = process.argv.slice(2);
  const event = name && EVENTS[name];
  if (!orderNumber || !event) {
    console.error(
      `Usage: npm run sms:test -- <order number> <${Object.keys(EVENTS).join("|")}>`,
    );
    process.exitCode = 1;
    return;
  }
  // Loaded here because these read .env as soon as they're imported.
  const { notifyOrder } = await import("../src/lib/notifications");
  const { db } = await import("../src/lib/db");
  await notifyOrder({ orderNumber }, event);
  await db.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
