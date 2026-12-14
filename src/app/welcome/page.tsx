import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser, safeNext } from "@/lib/auth";
import { AuthShell } from "../login/auth-shell";
import { WelcomeForm } from "./welcome-form";

export const metadata: Metadata = { title: "About you", robots: { index: false, follow: false } };

/** Asked once of accounts that don't have profession details yet (e.g. made before sign-up asked). */
export default async function WelcomePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const target = safeNext(next, "/home");
  const profile = await requireUser("/welcome");
  if (profile.profession) redirect(target);
  return (
    <AuthShell>
      <WelcomeForm next={target} firstName={profile.full_name?.split(" ")[0] ?? null} />
    </AuthShell>
  );
}
