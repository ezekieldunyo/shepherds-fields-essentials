import { describe, expect, it } from "vitest";
import {
  accountSchema,
  newAdminSchema,
  type AccountInput,
} from "@/lib/validation/admin-user";
import { errorsByPath } from "@/lib/validation/errors";

const account: AccountInput = {
  name: "Ama",
  email: " Ama@Example.com ",
  newPassword: "",
  confirmPassword: "",
  currentPassword: "old password",
};

function errors(change: Partial<AccountInput>) {
  const result = accountSchema.safeParse({ ...account, ...change });
  return result.success ? {} : errorsByPath(result.error);
}

describe("accountSchema", () => {
  it("accepts a change without a new password", () => {
    expect(accountSchema.parse(account).email).toBe("ama@example.com");
  });

  it("always needs the current password", () => {
    expect(errors({ currentPassword: "" })).toHaveProperty("currentPassword");
  });

  it("wants a long enough new password, typed twice", () => {
    expect(
      errors({ newPassword: "short", confirmPassword: "short" }),
    ).toHaveProperty("newPassword");
    expect(
      errors({ newPassword: "long enough 1", confirmPassword: "different" }),
    ).toHaveProperty("confirmPassword");
  });
});

it("refuses a password longer than bcrypt can use", () => {
  const admin = { name: "Ama", email: "ama@example.com" };
  const works = (password: string) =>
    newAdminSchema.safeParse({ ...admin, password }).success;
  expect(works("a".repeat(72))).toBe(true);
  expect(works("a".repeat(73))).toBe(false);
  expect(works("₵".repeat(25))).toBe(false); // 75 bytes
});
