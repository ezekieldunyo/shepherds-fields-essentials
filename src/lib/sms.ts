/**
 * Sending text messages. Server-only. `SMS_PROVIDER` picks the provider:
 * "console" only prints the message, "arkesel" really sends it.
 */
import { z } from "zod";

const ARKESEL_URL = "https://sms.arkesel.com/api/v2/sms/send";
const TIMEOUT_MS = 10_000;

export interface SmsProvider {
  /** `to` is E.164. Throws when the message wasn't accepted. */
  send(to: string, message: string): Promise<void>;
}

const consoleProvider: SmsProvider = {
  async send(to, message) {
    console.info(`[sms] to ${to} (${message.length} characters)\n${message}`);
  },
};

const arkeselEnv = z.object({
  SMS_API_KEY: z.string().min(1),
  SMS_SENDER_ID: z.string().min(1).max(11),
});

const arkeselResponse = z.object({
  status: z.literal("success"),
  // One entry per accepted number, plus one listing any it refused.
  data: z.array(z.looseObject({ id: z.string().optional() })),
});

const arkeselError = z.object({ message: z.string() });

/** https://developers.arkesel.com → SMS V2 → Send SMS */
function arkeselProvider(): SmsProvider {
  const env = arkeselEnv.safeParse(process.env);
  if (!env.success) {
    throw new Error(
      "Arkesel needs SMS_API_KEY and SMS_SENDER_ID (11 characters at most). See .env.example.",
    );
  }
  const { SMS_API_KEY, SMS_SENDER_ID } = env.data;

  return {
    async send(to, message) {
      const response = await fetch(ARKESEL_URL, {
        method: "POST",
        headers: { "api-key": SMS_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          sender: SMS_SENDER_ID,
          message,
          // Arkesel writes numbers as 233XXXXXXXXX, without the "+".
          recipients: [to.replace(/^\+/, "")],
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const json: unknown = await response.json().catch(() => null);
      const result = arkeselResponse.safeParse(json);
      if (!response.ok || !result.success) {
        const reason = arkeselError.safeParse(json).data?.message;
        throw new Error(
          `Arkesel refused the SMS (${response.status}): ${reason ?? "no message"}`,
        );
      }
      // A bad number still gets "success", but without a message id.
      if (!result.data.data.some((entry) => entry.id)) {
        throw new Error("Arkesel says the phone number is invalid");
      }
    },
  };
}

function getProvider(): SmsProvider {
  const name = process.env.SMS_PROVIDER;
  switch (name) {
    case "console":
      return consoleProvider;
    case "arkesel":
      return arkeselProvider();
    default:
      // No silent fallback: a live shop would stop texting without a sign.
      throw new Error(
        `SMS_PROVIDER must be "console" or "arkesel", not "${name ?? ""}"`,
      );
  }
}

/** Sends one SMS. Throws when it can't; order code uses `notifyOrder`. */
export async function sendSms(to: string, message: string): Promise<void> {
  await getProvider().send(to, message);
}
