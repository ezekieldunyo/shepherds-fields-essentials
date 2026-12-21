"use server";

import { CredentialsSignin } from "next-auth";
import { redirect } from "next/navigation";
import { LOGIN_PATH, signIn, signOut } from "@/lib/auth";
import { loginSchema } from "@/lib/validation/admin-user";
import type { ActionResult } from "./result";

/** Goes to the dashboard when it works. Tries are limited in `lib/auth.ts`. */
export async function logIn(
  _previous: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const wrong = {
    ok: false,
    message: "That email or password isn't right. Please try again.",
  } as const;
  const parsed = loginSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return wrong;
  try {
    await signIn("credentials", { ...parsed.data, redirect: false });
  } catch (error) {
    if (!(error instanceof CredentialsSignin)) throw error;
    return error.code === "too-many"
      ? {
          ok: false,
          message: "Too many tries. Please wait 15 minutes, then try again.",
        }
      : wrong;
  }
  redirect("/admin");
}

export async function logOut() {
  await signOut({ redirectTo: LOGIN_PATH });
}
