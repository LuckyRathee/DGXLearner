import "server-only";
import { createClient } from "@/lib/supabase/server";

const WINDOW_SECONDS = 15 * 60;

/**
 * True when this session was signed in by an emailed code or link in the last 15 minutes
 * (a password-reset code). Read from the session token's sign-in methods, which the browser
 * can't fake, so a stolen session alone can't change the password.
 */
export async function recentlyVerifiedByEmail(): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error || !data) return false;
  const now = Date.now() / 1000;
  return (data.currentAuthenticationMethods ?? []).some(
    (m) => typeof m === "object" && ["recovery", "otp", "magiclink"].includes(m.method) && now - m.timestamp < WINDOW_SECONDS,
  );
}
