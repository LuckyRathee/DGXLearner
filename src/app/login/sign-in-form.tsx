"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button, Field, Input } from "@/components/ui";
import { resendSignupCode, signIn, verifySignup } from "./actions";
import { PasswordInput } from "./password-input";
import { VerifyStep } from "./verify-step";

export function SignInForm({ next, notice }: { next: string | null; notice?: string | null }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<{ text: string; field?: string } | null>(null);
  const [verifying, setVerifying] = useState<{ email: string; message: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const q = next ? `?next=${encodeURIComponent(next)}` : "";

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await signIn(email, password, next);
      if (res.ok) return;
      if (res.unverified && res.email) return setVerifying({ email: res.email, message: res.error });
      setError({ text: res.error, field: res.field });
    });
  }

  if (verifying) {
    return (
      <VerifyStep
        email={verifying.email}
        title="Verify your email"
        intro="Your account isn't verified yet. We sent a code to"
        onVerify={async (code) => {
          const res = await verifySignup(verifying.email, code, next);
          return res.ok ? null : res.error;
        }}
        onResend={async () => {
          const res = await resendSignupCode(verifying.email, next);
          return res.ok ? null : res.error;
        }}
        onBack={() => setVerifying(null)}
      />
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-8" noValidate>
      <div className="flex flex-col gap-2">
        <h1 className="text-display font-semibold tracking-[-0.01em]">Sign in</h1>
        <p className="text-muted">
          New to DGX Learner?{" "}
          <Link href={`/signup${q}`} className="font-medium text-ink underline hover:text-accent-text">
            Create an account
          </Link>
        </p>
      </div>
      {notice ? <p role="status" className="rounded-[6px] bg-success-soft px-3 py-2.5 text-small text-success">{notice}</p> : null}
      <div className="flex flex-col gap-5">
        <Field label="Email" htmlFor="email" error={error?.field === "email" ? error.text : undefined}>
          <Input id="email" type="email" autoComplete="email" required placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11 text-[15px]" />
        </Field>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="password" className="text-small font-medium">Password</label>
            <Link href={`/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ""}`} className="text-small text-muted underline hover:text-accent-text">
              Forgot password?
            </Link>
          </div>
          <PasswordInput id="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          {error?.field === "password" ? <p className="text-small text-danger">{error.text}</p> : null}
        </div>
        {error && !error.field ? <p role="alert" className="text-small text-danger">{error.text}</p> : null}
        <Button type="submit" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</Button>
      </div>
    </form>
  );
}
