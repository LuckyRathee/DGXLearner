import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth";

/**
 * Landing page for the sign-in link in the email (the code works too).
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

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", userId).single();
  const target = safeNext(sp.get("next"), profile?.role === "admin" ? "/admin" : "/home");
  return NextResponse.redirect(new URL(target, request.nextUrl.origin));
}
