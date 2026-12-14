"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Button, Field, Input } from "@/components/ui";
import { sendCode, verifyCode } from "./actions";

const LENGTH = 6;
const RESEND_SECONDS = 60;

export function LoginForm({ next, linkError = false }: { next: string | null; linkError?: boolean }) {
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [digits, setDigits] = useState<string[]>(Array(LENGTH).fill(""));
  const [error, setError] = useState<string | null>(
    linkError ? "That sign-in link has expired or was already used. Enter your email for a new one." : null,
  );
  const [cooldown, setCooldown] = useState(0);
  const [pending, startTransition] = useTransition();
  const boxes = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  useEffect(() => {
    if (step === "code") boxes.current[0]?.focus();
  }, [step]);

  function requestCode(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await sendCode(email, next);
      if (!res.ok) return setError(res.error);
      setEmail(res.email);
      setDigits(Array(LENGTH).fill(""));
      setStep("code");
      setCooldown(RESEND_SECONDS);
    });
  }

  function submit(code: string) {
    setError(null);
    startTransition(async () => {
      const res = await verifyCode(email, code, next);
      if (res?.error) {
        setError(res.error);
        setDigits(Array(LENGTH).fill(""));
        boxes.current[0]?.focus();
      }
    });
  }

  function setDigit(i: number, value: string) {
    const clean = value.replace(/\D/g, "");
    if (clean.length > 1) return fill(clean, i);
    const nextDigits = [...digits];
    nextDigits[i] = clean;
    setDigits(nextDigits);
    if (clean && i < LENGTH - 1) boxes.current[i + 1]?.focus();
    if (nextDigits.every(Boolean)) submit(nextDigits.join(""));
  }

  function fill(text: string, from = 0) {
    const chars = text.replace(/\D/g, "").slice(0, LENGTH - from).split("");
    const nextDigits = [...digits];
    chars.forEach((c, k) => (nextDigits[from + k] = c));
    setDigits(nextDigits);
    const last = Math.min(from + chars.length, LENGTH - 1);
    boxes.current[last]?.focus();
    if (nextDigits.every(Boolean)) submit(nextDigits.join(""));
  }

  if (step === "email") {
    return (
      <form onSubmit={requestCode} className="flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-display font-semibold tracking-[-0.01em]">Sign in</h1>
          <p className="text-muted">We&apos;ll email you a 6-digit code. No password needed.</p>
        </div>
        <div className="flex flex-col gap-4">
          <Field label="Email" htmlFor="email" error={error ?? undefined}>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 text-[15px]"
            />
          </Field>
          <Button type="submit" disabled={pending}>
            {pending ? "Sending…" : "Send code"}
          </Button>
        </div>
        <p className="text-small text-muted">New here? Signing in with your email creates your account.</p>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-display font-semibold tracking-[-0.01em]">Check your email</h1>
        <p className="text-muted">
          Code sent to <span className="font-medium text-ink">{email}</span> ·{" "}
          <button type="button" className="underline hover:text-accent-text" onClick={() => { setStep("email"); setError(null); }}>
            Change
          </button>
        </p>
      </div>
      <fieldset className="flex flex-col gap-3" disabled={pending}>
        <legend className="mb-1.5 text-small font-medium">6-digit code</legend>
        <div className="flex gap-1.5 sm:gap-2" onPaste={(e) => { e.preventDefault(); fill(e.clipboardData.getData("text")); }}>
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => { boxes.current[i] = el; }}
              aria-label={`Digit ${i + 1}`}
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              maxLength={LENGTH}
              value={d}
              onChange={(e) => setDigit(i, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Backspace" && !digits[i] && i > 0) boxes.current[i - 1]?.focus();
              }}
              className="h-14 max-w-[52px] min-w-0 flex-1 rounded-[6px] border border-line-strong bg-surface text-center font-mono text-[24px] font-medium focus-visible:border-accent sm:h-[60px]"
            />
          ))}
        </div>
        <p className="text-small text-muted">Paste the whole code; it submits on the last digit. If the email has a sign-in link instead, open it in this browser.</p>
        {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
      </fieldset>
      <Button type="button" disabled={pending || digits.some((d) => !d)} onClick={() => submit(digits.join(""))}>
        {pending ? "Checking…" : "Verify and continue"}
      </Button>
      <p className="label-mono num text-muted">
        {cooldown > 0 ? (
          <>Resend code in 0:{String(cooldown).padStart(2, "0")}</>
        ) : (
          <button type="button" className="underline hover:text-accent-text" onClick={() => requestCode()}>
            Resend code
          </button>
        )}
      </p>
    </div>
  );
}
