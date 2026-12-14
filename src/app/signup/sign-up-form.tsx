"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowLeft } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import { DetailsFields } from "@/components/details-fields";
import { PASSWORD_RULES } from "@/lib/password";
import { emptyDetails, parseDetails, type DetailsErrors, type ProfileDetails } from "@/lib/profile-details";
import { resendSignupCode, signUp, verifySignup } from "../login/actions";
import { PasswordInput } from "../login/password-input";
import { VerifyStep } from "../login/verify-step";

type Step = "about" | "account" | "verify";

function Steps({ step }: { step: Step }) {
  const n = step === "about" ? 1 : step === "account" ? 2 : 3;
  return (
    <p className="label-mono num text-muted">
      Step {n} of 3 · {n === 1 ? "About you" : n === 2 ? "Your account" : "Verify email"}
    </p>
  );
}

export function SignUpForm({ next }: { next: string | null }) {
  const [step, setStep] = useState<Step>("about");
  const [name, setName] = useState("");
  const [details, setDetails] = useState<ProfileDetails>(emptyDetails);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string; form?: string; details?: DetailsErrors }>({});
  const [pending, startTransition] = useTransition();
  const q = next ? `?next=${encodeURIComponent(next)}` : "";

  function toAccount(e: React.FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!name.trim()) next.name = "Enter your name.";
    const d = parseDetails(details);
    if (!d.ok) next.details = d.errors;
    setErrors(next);
    if (!next.name && !next.details) setStep("account");
  }

  function create(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    startTransition(async () => {
      const res = await signUp(name, details, email, password, next);
      if (res.ok) return setStep("verify");
      if (res.details || res.field === "name") {
        setStep("about");
        return setErrors({ name: res.field === "name" ? res.error : undefined, details: res.details });
      }
      setErrors(res.field === "email" || res.field === "password" ? { [res.field]: res.error } : { form: res.error });
    });
  }

  if (step === "verify") {
    return (
      <div className="flex flex-col gap-6">
        <Steps step="verify" />
        <VerifyStep
          email={email.trim().toLowerCase()}
          title="Verify your email"
          intro="We sent a 6-digit code to"
          onVerify={async (code) => {
            const res = await verifySignup(email, code, next);
            return res.ok ? null : res.error;
          }}
          onResend={async () => {
            const res = await resendSignupCode(email, next);
            return res.ok ? null : res.error;
          }}
          onBack={() => setStep("account")}
        />
      </div>
    );
  }

  if (step === "account") {
    return (
      <form onSubmit={create} className="flex flex-col gap-8" noValidate>
        <div className="flex flex-col gap-3">
          <Steps step="account" />
          <h1 className="text-display font-semibold tracking-[-0.01em]">Your account</h1>
          <p className="text-muted">You&apos;ll sign in with this email and password. We&apos;ll send a code to check the email is yours.</p>
        </div>
        <div className="flex flex-col gap-5">
          <Field label="Email" htmlFor="email" error={errors.email}>
            <Input id="email" type="email" autoComplete="email" required placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11 text-[15px]" />
          </Field>
          <Field label="Password" hint={PASSWORD_RULES} htmlFor="password" error={errors.password}>
            <PasswordInput id="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          {errors.form ? <p role="alert" className="text-small text-danger">{errors.form}</p> : null}
          <Button type="submit" disabled={pending}>{pending ? "Creating account…" : "Create account"}</Button>
          <button type="button" onClick={() => setStep("about")} className="inline-flex items-center gap-1.5 self-start text-small text-muted hover:text-ink">
            <ArrowLeft className="size-3.5" aria-hidden="true" /> Back to your details
          </button>
        </div>
        <p className="text-small text-muted">
          By creating an account you agree to the <Link href="/terms" className="underline hover:text-ink">Terms</Link> and{" "}
          <Link href="/privacy" className="underline hover:text-ink">Privacy policy</Link>.
        </p>
      </form>
    );
  }

  return (
    <form onSubmit={toAccount} className="flex flex-col gap-8" noValidate>
      <div className="flex flex-col gap-3">
        <Steps step="about" />
        <h1 className="text-display font-semibold tracking-[-0.01em]">Create your account</h1>
        <p className="text-muted">
          Already have one?{" "}
          <Link href={`/login${q}`} className="font-medium text-ink underline hover:text-accent-text">Sign in</Link>
        </p>
      </div>
      <div className="flex flex-col gap-5">
        <Field label="Full name" htmlFor="name" error={errors.name}>
          <Input id="name" autoComplete="name" required maxLength={80} placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} className="h-11 text-[15px]" />
        </Field>
        <DetailsFields value={details} onChange={setDetails} errors={errors.details} idPrefix="signup" />
        <Button type="submit">Continue</Button>
      </div>
    </form>
  );
}
