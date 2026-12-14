import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { recentlyVerifiedByEmail } from "@/lib/recent-verification";
import { LinkButton } from "@/components/ui";
import { AuthShell } from "../login/auth-shell";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false, follow: false } };

export default async function ResetPasswordPage() {
  const profile = await requireUser("/forgot-password");
  const allowed = await recentlyVerifiedByEmail();
  return (
    <AuthShell>
      {allowed ? (
        <ResetForm email={profile.email} />
      ) : (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-display font-semibold tracking-[-0.01em]">Reset link expired</h1>
            <p className="text-muted">For your security, a new password can only be set within 15 minutes of entering a reset code.</p>
          </div>
          <LinkButton href={`/forgot-password?email=${encodeURIComponent(profile.email)}`}>Send a new code</LinkButton>
        </div>
      )}
    </AuthShell>
  );
}
