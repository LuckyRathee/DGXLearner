import type { Metadata } from "next";
import { AuthShell } from "./auth-shell";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

const notices: Record<string, string> = {
  link: "That email link has expired or was already used. Sign in, or ask for a new code.",
  verified: "Your email is verified. Sign in to continue.",
  reset: "Your password has been changed. Sign in with the new one.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; done?: string }> }) {
  const { next, error, done } = await searchParams;
  const notice = notices[error ?? done ?? ""] ?? null;
  return (
    <AuthShell>
      <SignInForm next={next ?? null} notice={notice} />
    </AuthShell>
  );
}
