"use client";

import { useRef, useState, type SyntheticEvent } from "react";
import { brandButton, card, cardTitle } from "@/components/ui/styles";
import { saveAccount } from "@/server/actions/admin/account";
import { Field, Tick } from "./Field";
import { ErrorMessage, SavedMessage } from "./Message";
import { useAdminAction } from "./useAdminAction";

export function AccountForm({
  name,
  email,
  justSaved,
}: {
  name: string;
  email: string;
  justSaved: boolean;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [saved, setSaved] = useState(justSaved);
  const [showPasswords, setShowPasswords] = useState(false);
  const { isBusy, message, errors, run, clearError } = useAdminAction();
  const passwordType = showPasswords ? "text" : "password";

  function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "");
    setSaved(false);
    run(
      () =>
        saveAccount({
          name: text("name"),
          email: text("email"),
          newPassword: text("newPassword"),
          confirmPassword: text("confirmPassword"),
          currentPassword: text("currentPassword"),
        }),
      () => {
        for (const key of [
          "newPassword",
          "confirmPassword",
          "currentPassword",
        ]) {
          const input = form.current?.elements.namedItem(key);
          if (input instanceof HTMLInputElement) input.value = "";
        }
        setSaved(true);
      },
    );
  }

  return (
    <form
      ref={form}
      onSubmit={onSubmit}
      onChange={(e) => {
        const { name } = e.target as Partial<HTMLInputElement>;
        if (name) clearError(name);
        setSaved(false);
      }}
      noValidate
      className="space-y-4"
    >
      <section className={`${card} space-y-4`}>
        <h2 className={cardTitle}>Your details</h2>
        <Field
          name="name"
          label="Name"
          autoComplete="name"
          defaultValue={name}
          error={errors.name}
        />
        <Field
          name="email"
          label="Email (you log in with this)"
          type="email"
          autoComplete="username"
          defaultValue={email}
          error={errors.email}
        />
      </section>

      <section className={`${card} space-y-4`}>
        <h2 className={cardTitle}>New password</h2>
        <p className="text-sm text-gray-700">
          Leave these empty to keep your password. A new password logs out your
          other phones and computers.
        </p>
        <Field
          name="newPassword"
          label="New password"
          type={passwordType}
          autoComplete="new-password"
          autoCapitalize="none"
          hint="At least 10 characters. Three or four words together work well."
          error={errors.newPassword}
        />
        <Field
          name="confirmPassword"
          label="New password again"
          type={passwordType}
          autoComplete="new-password"
          autoCapitalize="none"
          error={errors.confirmPassword}
        />
      </section>

      <section className={`${card} space-y-4`}>
        <Field
          name="currentPassword"
          label="Current password"
          type={passwordType}
          autoComplete="current-password"
          autoCapitalize="none"
          hint="Needed for any change, to keep your account safe."
          error={errors.currentPassword}
        />
        <Tick
          label="Show passwords"
          checked={showPasswords}
          onChange={(e) => setShowPasswords(e.target.checked)}
        />
        <ErrorMessage>{message}</ErrorMessage>
        <SavedMessage>{saved ? "Your changes are saved." : null}</SavedMessage>
        <button
          type="submit"
          disabled={isBusy}
          className={`${brandButton} w-full`}
        >
          {isBusy ? "Saving…" : "Save changes"}
        </button>
      </section>
    </form>
  );
}
