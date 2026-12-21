"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { updateAccount } from "@/lib/admin-users";
import { requireAdmin, signIn } from "@/lib/auth";
import { allowAttempt, clearAttempts } from "@/lib/rate-limit";
import { accountSchema, type AccountInput } from "@/lib/validation/admin-user";
import { errorsByPath } from "@/lib/validation/errors";
import { CHECK_FIELDS, type ActionResult } from "./result";

export async function saveAccount(input: AccountInput): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsed = accountSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: CHECK_FIELDS,
      errors: errorsByPath(parsed.error),
    };
  }

  const key = `account:${admin.id}`;
  if (!(await allowAttempt(key, 8, 15))) {
    return {
      ok: false,
      message: "Too many tries. Please wait 15 minutes, then try again.",
    };
  }
  const result = await updateAccount(admin.id, parsed.data);
  if (result === "wrong-password") {
    return {
      ok: false,
      message: CHECK_FIELDS,
      errors: { currentPassword: "This isn't your current password." },
    };
  }
  if (result === "email-taken") {
    return {
      ok: false,
      message: CHECK_FIELDS,
      errors: { email: "Another admin already uses this email." },
    };
  }

  await clearAttempts(key);
  const { email, newPassword } = parsed.data;
  if (newPassword) {
    // The change signed out every device. Log this one back in.
    await signIn("credentials", {
      email,
      password: newPassword,
      redirect: false,
    });
    // This request still has the old login, so load the page with the new one.
    redirect(`/admin/account?saved=${Date.now()}`);
  }
  refresh();
  return { ok: true };
}
