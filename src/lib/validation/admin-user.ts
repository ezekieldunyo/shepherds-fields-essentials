import { z } from "zod";

export const PASSWORD_MIN = 10;

export const adminEmail = z
  .string()
  .trim()
  .toLowerCase()
  .max(200, "Use a shorter email address.")
  .pipe(z.email("Enter an email address, like ama@example.com."));

const adminName = z
  .string()
  .trim()
  .min(2, "Enter your name.")
  .max(80, "Use a shorter name.");

export const newPassword = z
  .string()
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
  // bcrypt ignores everything after 72 bytes.
  .refine((value) => new TextEncoder().encode(value).length <= 72, {
    message: "Use a shorter password.",
  });

export const newAdminSchema = z.object({
  name: adminName,
  email: adminEmail,
  password: newPassword,
});

export const loginSchema = z.object({
  email: adminEmail,
  password: z.string().min(1).max(200),
});

export const accountSchema = z
  .object({
    name: adminName,
    email: adminEmail,
    /** Empty means "keep my password". */
    newPassword: z.literal("").or(newPassword),
    confirmPassword: z.string(),
    currentPassword: z.string().min(1, "Enter your current password.").max(200),
  })
  .refine((form) => form.newPassword === form.confirmPassword, {
    path: ["confirmPassword"],
    message: "The two new passwords don't match.",
    // Also check this while another field is wrong.
    when: ({ value }) => typeof value === "object" && value !== null,
  });

export type AccountInput = z.input<typeof accountSchema>;
