/**
 * Runs a script on the demo database (.env.demo), never on the one in .env.
 * See README → "Demo shop".
 *
 *   npm run demo:catalog   products and delivery areas
 *   npm run demo:photos    photos in product-photos/
 *   npm run demo:orders    4 test orders, dated today and yesterday
 */
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";

/** The same Neon database has one address with "-pooler" and one without. */
function hostOf(url: string): string {
  return new URL(url).hostname.replace("-pooler", "");
}

function demoDatabaseUrl(): string {
  const read = (file: string) =>
    existsSync(file) ? parseEnv(readFileSync(file, "utf8")) : {};
  const url = read(".env.demo").DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL in .env.demo is empty. Paste the pooled address of the Neon demo branch there. Nothing was changed.",
    );
  }
  const dev = read(".env");
  for (const other of [dev.DATABASE_URL, dev.DIRECT_URL]) {
    if (other && hostOf(other) === hostOf(url)) {
      throw new Error(
        "DATABASE_URL in .env.demo is the same database as in .env. Nothing was changed.",
      );
    }
  }
  return url;
}

async function main() {
  // Set before anything reads it. Loading .env later doesn't replace it.
  process.env.DATABASE_URL = demoDatabaseUrl();

  const task = process.argv[2];
  if (task === "photos") {
    await import("./sync-photos");
    return;
  }
  const { loadCatalog, loadOrders, printCounts } = await import("./demo-load");
  const { db } = await import("../src/lib/db");
  try {
    if (task === "catalog") await loadCatalog();
    else if (task === "orders") await loadOrders();
    else throw new Error("Say what to load: catalog, photos or orders.");
    await printCounts();
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
