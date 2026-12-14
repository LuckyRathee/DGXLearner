"use client";

import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { CodeInput } from "./code-input";

const RESEND_SECONDS = 60;

/** "Check your email": six boxes for the code, plus resend with a cooldown. */
export function VerifyStep({
  email,
  title,
  intro,
  initialError,
  onVerify,
  onResend,
  onBack,
}: {
  email: string;
  title: string;
  intro: string;
  initialError?: string | null;
  onVerify: (code: string) => Promise<string | null>;
  onResend: () => Promise<string | null>;
  onBack: () => void;
}) {
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(RESEND_SECONDS);
  const [resetKey, setResetKey] = useState(0);
  const [code, setCode] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  function verify(value: string) {
    setCode(value);
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const err = await onVerify(value);
      if (err) {
        setError(err);
        setCode("");
        setResetKey((k) => k + 1);
      }
    });
  }

  function resend() {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const err = await onResend();
      if (err) return setError(err);
      setNotice("New code sent. Use the latest email.");
      setCooldown(RESEND_SECONDS);
      setResetKey((k) => k + 1);
    });
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-display font-semibold tracking-[-0.01em]">{title}</h1>
        <p className="text-muted">
          {intro} <span className="font-medium break-all text-ink">{email}</span> ·{" "}
          <button type="button" className="underline hover:text-accent-text" onClick={onBack}>
            Change
          </button>
        </p>
      </div>
      <fieldset className="flex flex-col gap-3" disabled={pending}>
        <legend className="mb-1.5 text-small font-medium">6-digit code</legend>
        <CodeInput onComplete={verify} disabled={pending} resetKey={resetKey} />
        <p className="text-small text-muted">Paste the code or type it in; it checks as soon as all 6 digits are in. Codes expire after 1 hour. If the email has a button or link instead of a code, open it in this browser.</p>
        {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
        {notice ? <p role="status" className="text-small text-success">{notice}</p> : null}
      </fieldset>
      <Button type="button" disabled={pending || code.length !== 6} onClick={() => verify(code)}>
        {pending ? "Checking…" : "Verify"}
      </Button>
      <p className="label-mono num text-muted">
        {cooldown > 0 ? (
          <>Resend code in 0:{String(cooldown).padStart(2, "0")}</>
        ) : (
          <button type="button" className="underline hover:text-accent-text" onClick={resend} disabled={pending}>
            Resend code
          </button>
        )}
      </p>
    </div>
  );
}
