/** Admin logins: checking passwords, creating and changing accounts. Server-only. */
import bcrypt from "bcryptjs";
import type { z } from "zod";
import { db } from "./db";
import { isUniqueClash } from "./db-errors";
import type { accountSchema, newAdminSchema } from "./validation/admin-user";

const BCRYPT_ROUNDS = 12;

// A real hash that matches nothing anyone knows. Comparing with it makes an
// unknown email take as long as a wrong password.
const NO_USER_HASH =
  "$2b$12$ATNnRJDozNiSpbqjnrDpP.ixYD.pXgrYwheJ.XglHVZriawWwBWS2";

/** The admin with this email and password, or null. */
export async function checkLogin(email: string, password: string) {
  const user = await db.adminUser.findUnique({ where: { email } });
  const matches = await bcrypt.compare(
    password,
    user?.passwordHash ?? NO_USER_HASH,
  );
  return user && matches ? user : null;
}

/** False when the email already has a login. */
export async function createAdmin(
  input: z.output<typeof newAdminSchema>,
): Promise<boolean> {
  const { name, email, password } = input;
  const existing = await db.adminUser.findUnique({ where: { email } });
  if (existing) return false;
  try {
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    await db.adminUser.create({ data: { name, email, passwordHash } });
    return true;
  } catch (error) {
    if (isUniqueClash(error)) return false;
    throw error;
  }
}

export type UpdateAccountResult = "saved" | "wrong-password" | "email-taken";

/**
 * Changes an admin's own details, only with their current password. A new
 * password signs out every other device (see `requireAdmin`).
 */
export async function updateAccount(
  id: string,
  input: z.output<typeof accountSchema>,
): Promise<UpdateAccountResult> {
  const user = await db.adminUser.findUniqueOrThrow({ where: { id } });
  if (!(await bcrypt.compare(input.currentPassword, user.passwordHash))) {
    return "wrong-password";
  }
  try {
    await db.adminUser.update({
      where: { id },
      data: {
        name: input.name,
        email: input.email,
        ...(input.newPassword && {
          passwordHash: await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS),
          sessionVersion: { increment: 1 },
        }),
      },
    });
    return "saved";
  } catch (error) {
    if (isUniqueClash(error)) return "email-taken";
    throw error;
  }
}
