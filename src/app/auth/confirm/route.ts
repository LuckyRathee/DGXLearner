import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth";

/**
 * Landing page for links in auth emails (sign-up verification, password reset), used while the
 * emails carry links instead of 6-digit codes.
 * Handles both link styles Supabase can send: ?code= (PKCE) and ?token_hash=&type=.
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

  const to = request.nextUrl.clone();
  to.search = "";
  if (!userId) {
    to.pathname = "/login";
    to.searchParams.set("error", "link");
    return NextResponse.redirect(to);
  }

  // A password-reset link goes straight to choosing a new password.
  if (type === "recovery" || sp.get("next") === "/reset-password") {
    return NextResponse.redirect(new URL("/reset-password", request.nextUrl.origin));
  }

  // New accounts without profession details answer those first; admins reach the panel only via /admin.
  const target = safeNext(sp.get("next"), "/home");
  const { data: profile } = await supabase.from("profiles").select("profession").eq("id", userId).single();
  const to2 = profile?.profession ? target : `/welcome?next=${encodeURIComponent(target)}`;
  return NextResponse.redirect(new URL(to2, request.nextUrl.origin));
}
