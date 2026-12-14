"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowLeft } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import { sendResetCode, verifyResetCode } from "../login/actions";
import { VerifyStep } from "../login/verify-step";

export function ForgotForm({ initialEmail }: { initialEmail: string }) {
  const [email, setEmail] = useState(initialEmail);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function send(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await sendResetCode(email);
      if (!res.ok) return setError(res.error);
      setSentTo(res.email);
    });
  }

  if (sentTo) {
    return (
      <VerifyStep
        email={sentTo}
        title="Check your email"
        intro="If there's an account for this email, we've sent a 6-digit code to"
        onVerify={async (code) => {
          const res = await verifyResetCode(sentTo, code);
          return res.ok ? null : res.error;
        }}
        onResend={async () => {
          const res = await sendResetCode(sentTo);
          return res.ok ? null : res.error;
        }}
        onBack={() => setSentTo(null)}
      />
    );
  }

  return (
    <form onSubmit={send} className="flex flex-col gap-8" noValidate>
      <div className="flex flex-col gap-2">
        <h1 className="text-display font-semibold tracking-[-0.01em]">Reset your password</h1>
        <p className="text-muted">Enter your account email. We&apos;ll send a 6-digit code, then you choose a new password.</p>
      </div>
      <div className="flex flex-col gap-5">
        <Field label="Email" htmlFor="email" error={error ?? undefined}>
          <Input id="email" type="email" autoComplete="email" required placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11 text-[15px]" />
        </Field>
        <Button type="submit" disabled={pending}>{pending ? "Sending…" : "Send code"}</Button>
        <Link href="/login" className="inline-flex items-center gap-1.5 self-start text-small text-muted hover:text-ink">
          <ArrowLeft className="size-3.5" aria-hidden="true" /> Back to sign in
        </Link>
      </div>
    </form>
  );
}
