/**
 * Creates an admin login without running the seed. See README → "Admin".
 *
 *   npm run admin:create
 *
 * Asks for the name, email and password. They can also come from --name,
 * --email and --password, or ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD.
 * Refuses an email that already has a login.
 */
import { existsSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { parseArgs } from "node:util";
import { newAdminSchema } from "../src/lib/validation/admin-user";

if (existsSync(".env")) process.loadEnvFile(".env");

/** Asks in the terminal. A hidden answer isn't shown while it's typed. */
async function ask(question: string, hidden = false): Promise<string> {
  if (!process.stdin.isTTY) {
    throw new Error(
      `${question} is missing. Pass --name, --email and --password.`,
    );
  }
  let isMuted = false;
  const output = new Writable({
    write(chunk, _encoding, done) {
      if (!isMuted) process.stdout.write(chunk);
      done();
    },
  });
  const terminal = createInterface({
    input: process.stdin,
    output,
    terminal: true,
  });
  try {
    const answer = terminal.question(`${question}: `);
    isMuted = hidden; // The question is on screen by now.
    return await answer;
  } finally {
    terminal.close();
    if (hidden) process.stdout.write("\n");
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      name: { type: "string" },
      email: { type: "string" },
      password: { type: "string" },
    },
  });
  const { env } = process;
  const name = values.name ?? env.ADMIN_NAME ?? (await ask("Name"));
  const email = values.email ?? env.ADMIN_EMAIL ?? (await ask("Email"));
  let password = values.password ?? env.ADMIN_PASSWORD;
  if (password === undefined) {
    password = await ask("Password (hidden while you type)", true);
    if (password !== (await ask("Same password again", true))) {
      throw new Error("The two passwords don't match. Nothing was created.");
    }
  }

  const parsed = newAdminSchema.safeParse({ name, email, password });
  if (!parsed.success) {
    throw new Error(
      parsed.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("\n"),
    );
  }

  // Loaded here because the database address is read as soon as it's imported.
  const { createAdmin } = await import("../src/lib/admin-users");
  const { db } = await import("../src/lib/db");
  try {
    if (!(await createAdmin(parsed.data))) {
      throw new Error(
        `${parsed.data.email} already has an admin login. Nothing was changed.`,
      );
    }
    console.log(`Created. Log in at /admin with ${parsed.data.email}.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
