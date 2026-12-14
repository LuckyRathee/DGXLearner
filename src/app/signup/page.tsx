import type { Metadata } from "next";
import { AuthShell } from "../login/auth-shell";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = { title: "Create account", robots: { index: false, follow: false } };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <AuthShell>
      <SignUpForm next={next ?? null} />
    </AuthShell>
  );
}
