/**
 * Sends a Paystack-style webhook to the local server, for testing without a
 * tunnel. See README → "Testing Paystack payments".
 *
 *   npm run paystack:webhook -- <reference> [--times 2] [--forged]
 *
 * It can't fake a payment: the server still asks Paystack to verify it.
 */
import { parseArgs } from "node:util";
import { signWebhook } from "../src/lib/paystack";

process.loadEnvFile(".env");

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    times: { type: "string", default: "1" },
    forged: { type: "boolean", default: false },
    url: {
      type: "string",
      default: "http://localhost:3000/api/webhooks/paystack",
    },
  },
});

const [reference] = positionals;
const times = Number(values.times);
if (!reference || !Number.isInteger(times) || times < 1) {
  console.error(
    "Usage: npm run paystack:webhook -- <reference> [--times 2] [--forged]",
  );
  process.exit(1);
}
if (!process.env.PAYSTACK_SECRET_KEY?.startsWith("sk_test_")) {
  console.error("This only works with a Paystack test key (sk_test_…).");
  process.exit(1);
}

const body = JSON.stringify({ event: "charge.success", data: { reference } });
const signature = values.forged
  ? signWebhook(body, "not-the-real-key")
  : signWebhook(body);

async function main() {
  // All at once, which is the hardest case for "only count it once".
  const answers = await Promise.all(
    Array.from({ length: times }, async () => {
      const response = await fetch(values.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-paystack-signature": signature,
        },
        body,
      });
      return `${response.status} ${await response.text()}`;
    }),
  );
  answers.forEach((answer) => console.log(answer));
}

main().catch((error) => {
  console.error("Is the server running? (npm run dev)", error);
  process.exitCode = 1;
});
