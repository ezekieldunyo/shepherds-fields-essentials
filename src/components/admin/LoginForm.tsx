"use client";

import { useActionState, useState } from "react";
import { brandButton } from "@/components/ui/styles";
import { logIn } from "@/server/actions/admin/session";
import { Field, Tick } from "./Field";
import { ErrorMessage } from "./Message";

export function LoginForm() {
  const [result, action, isBusy] = useActionState(logIn, null);
  // Kept here because React empties a form after sending it.
  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={action} className="space-y-4">
      <Field
        name="email"
        label="Email"
        type="email"
        autoComplete="username"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Field
        name="password"
        label="Password"
        type={showPassword ? "text" : "password"}
        autoComplete="current-password"
        autoCapitalize="none"
        required
      />
      <Tick
        label="Show password"
        checked={showPassword}
        onChange={(e) => setShowPassword(e.target.checked)}
      />
      <ErrorMessage>
        {!isBusy && result && !result.ok ? result.message : null}
      </ErrorMessage>
      <button
        type="submit"
        disabled={isBusy}
        className={`${brandButton} w-full`}
      >
        {isBusy ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}
