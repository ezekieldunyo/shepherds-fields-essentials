/** Limits how often something can be tried. Server-only. */
import { db } from "./db";

/**
 * Counts one try and says whether it's allowed: at most `limit` tries per key
 * every `minutes`. Kept in the database because on Vercel each request can run
 * on a different server.
 */
export async function allowAttempt(
  key: string,
  limit: number,
  minutes: number,
): Promise<boolean> {
  const now = new Date();
  const resetAt = new Date(now.getTime() + minutes * 60_000);
  // One statement, so tries sent at the same moment are all counted.
  const [row] = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt")
    VALUES (${key}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" <= ${now}
        THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" <= ${now}
        THEN ${resetAt} ELSE "RateLimit"."resetAt" END
    RETURNING "count"`;
  return row.count <= limit;
}

/** The visitor's internet address. On Vercel, visitors can't fake it. */
export function clientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}

/** Forgets the tries for these keys, and any that are past their time. */
export async function clearAttempts(...keys: string[]): Promise<void> {
  await db.rateLimit.deleteMany({
    where: { OR: [{ key: { in: keys } }, { resetAt: { lte: new Date() } }] },
  });
}
