import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Pages and server actions can be requested directly, without the admin
 * layout, so each one must check the session itself (NF-05).
 */
const files = (dir: string, name: RegExp) =>
  readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((file) => name.test(file))
    .map((file) => path.join(dir, file));

const pages = files("src/app/admin/(protected)", /(page|layout)\.tsx$/);
const actions = files("src/server/actions/admin", /\.ts$/).filter(
  (file) =>
    readFileSync(file, "utf8").startsWith('"use server"') &&
    // Logging in and out work without a session.
    path.basename(file) !== "session.ts",
);

describe("admin session checks", () => {
  it("finds the files", () => {
    expect(pages.length).toBeGreaterThanOrEqual(9);
    expect(actions.length).toBeGreaterThanOrEqual(3);
  });

  it.each(pages)("%s starts with requireAdmin()", (file) => {
    expect(readFileSync(file, "utf8")).toMatch(
      /export default async function \w+\([^)]*\)[^{]*\{\s*(?:const [^=]+ = )?await requireAdmin\(\);/,
    );
  });

  it.each(actions)("every action in %s starts with requireAdmin()", (file) => {
    const code = readFileSync(file, "utf8");
    const exported = code.match(/^export (?!type|interface)/gm) ?? [];
    const guarded =
      code.match(
        /^export async function \w+\([^)]*\): Promise<\w+> \{\s*(?:const \w+ = )?await requireAdmin\(\);/gm,
      ) ?? [];
    expect(guarded).toHaveLength(exported.length);
  });
});
