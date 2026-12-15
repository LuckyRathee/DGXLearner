import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth";

/**
 * Landing page for links in auth emails (sign-up verification, password reset), used while the
 * emails carry links instead of 6-digit codes.
 * Handles both link styles Supabase can send: ?code= (PKCE) and ?token_hash=&type=.
 *
 * Redirects are relative on purpose: behind a reverse proxy, request.nextUrl.origin is the
 * internal address (localhost:3000), not the public one.
 */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const supabase = await createClient();

  let userId: string | null = null;
  const code = sp.get("code");
  const tokenHash = sp.get("token_hash");
  const type = sp.get("type") as EmailOtpType | null;

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) userId = data.user?.id ?? null;
  } else if (tokenHash && type) {
    const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) userId = data.user?.id ?? null;
  }

  if (!userId) redirect("/login?error=link");

  // A password-reset link goes straight to choosing a new password.
  if (type === "recovery" || sp.get("next") === "/reset-password") redirect("/reset-password");

  // New accounts without profession details answer those first; admins reach the panel only via /admin.
  const target = safeNext(sp.get("next"), "/home");
  const { data: profile } = await supabase.from("profiles").select("profession").eq("id", userId).single();
  redirect(profile?.profession ? target : `/welcome?next=${encodeURIComponent(target)}`);
}
