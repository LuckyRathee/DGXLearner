"use client";

import { useState, useTransition } from "react";
import { Button, Field } from "@/components/ui";
import { PASSWORD_RULES } from "@/lib/password";
import { setNewPassword } from "../login/actions";
import { PasswordInput } from "../login/password-input";

export function ResetForm({ email }: { email: string }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await setNewPassword(password, confirm);
      if (!res.ok) setError(res.error);
    });
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-8" noValidate>
      <div className="flex flex-col gap-2">
        <h1 className="text-display font-semibold tracking-[-0.01em]">Choose a new password</h1>
        <p className="text-muted">
          For <span className="font-medium break-all text-ink">{email}</span>
        </p>
      </div>
      <div className="flex flex-col gap-5">
        <input type="email" autoComplete="username" value={email} readOnly hidden />
        <Field label="New password" hint={PASSWORD_RULES} htmlFor="password">
          <PasswordInput id="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Field label="Type it again" htmlFor="confirm">
          <PasswordInput id="confirm" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Field>
        {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save password"}</Button>
      </div>
    </form>
  );
}
