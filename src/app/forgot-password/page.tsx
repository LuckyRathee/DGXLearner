import type { Metadata } from "next";
import { AuthShell } from "../login/auth-shell";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Reset password", robots: { index: false, follow: false } };

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  return (
    <AuthShell>
      <ForgotForm initialEmail={email ?? ""} />
    </AuthShell>
  );
}
