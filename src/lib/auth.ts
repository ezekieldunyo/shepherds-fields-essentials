/** Admin login with Auth.js (A-01, NF-05). Server-only. */
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { checkLogin } from "./admin-users";
import { db } from "./db";
import { allowAttempt, clearAttempts } from "./rate-limit";
import { loginSchema } from "./validation/admin-user";

export const LOGIN_PATH = "/admin/login";
const TRY_AGAIN_MINUTES = 15;

declare module "next-auth" {
  interface User {
    sessionVersion?: number;
  }
}

export class TooManyLogins extends CredentialsSignin {
  code = "too-many";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  // Vercel sets the host itself; this is also needed for `npm run start`.
  trustHost: true,
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 30 },
  pages: { signIn: LOGIN_PATH, error: LOGIN_PATH },
  logger: {
    error(error) {
      // A wrong password isn't a fault, so one line without a stack trace.
      if (error instanceof CredentialsSignin) {
        console.warn(`Admin login refused (${error.code})`);
      } else console.error(error);
    },
  },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      // Every login goes through here, so this is where tries are limited.
      async authorize(input, request) {
        const parsed = loginSchema.safeParse(input);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;
        const ip =
          request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
          "unknown";
        const ipKey = `login:ip:${ip}`;
        const emailKey = `login:email:${email}`;
        // The email limit is higher, so a stranger who knows the owner's email
        // can't lock her out with a few wrong passwords.
        if (
          !(await allowAttempt(ipKey, 8, TRY_AGAIN_MINUTES)) ||
          !(await allowAttempt(emailKey, 40, TRY_AGAIN_MINUTES))
        ) {
          throw new TooManyLogins();
        }
        const user = await checkLogin(email, password);
        if (!user) return null;
        await clearAttempts(ipKey, emailKey);
        return { id: user.id, sessionVersion: user.sessionVersion };
      },
    }),
  ],
  callbacks: {
    // `user` is only there at login. Name and email aren't kept in the cookie:
    // `requireAdmin` reads them from the database.
    jwt({ token, user }) {
      return user
        ? { sub: user.id, sessionVersion: user.sessionVersion }
        : token;
    },
    session({ session, token }) {
      return {
        expires: session.expires,
        user: {
          id: token.sub,
          sessionVersion: token.sessionVersion as number,
        },
      };
    },
  },
});

/** The logged-in admin, or null. */
export const getAdmin = cache(async () => {
  await connection(); // Never prerender or prefetch admin data.
  const user = (await auth())?.user;
  if (!user?.id) return null;
  // Asking the database means a deleted admin, or a login from before a
  // password change, stops working at once.
  return db.adminUser.findFirst({
    where: { id: user.id, sessionVersion: user.sessionVersion ?? -1 },
    select: { id: true, name: true, email: true },
  });
});

/**
 * Call this first in every admin page and admin server action. Sends anyone
 * who isn't logged in to the login page. The check in the admin layout isn't
 * enough: pages and actions can be requested without it.
 */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect(LOGIN_PATH);
  return admin;
}
