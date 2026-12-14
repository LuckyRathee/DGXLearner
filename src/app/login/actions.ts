"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser, safeNext } from "@/lib/auth";
import { env } from "@/lib/env";
import { recentlyVerifiedByEmail } from "@/lib/recent-verification";
import { PASSWORD_RULES, passwordSchema } from "@/lib/password";
import { parseDetails, type DetailsErrors, type ProfileDetails } from "@/lib/profile-details";

/*
 * Email + password accounts. A 6-digit code is emailed only to verify a new account's email
 * and to reset a forgotten password.
 */

const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address.");

type Field = "name" | "email" | "password" | "code";
export type AuthResult =
  | { ok: true; email: string }
  | { ok: false; error: string; field?: Field; unverified?: boolean; email?: string; details?: DetailsErrors };

function fail(error: string, field?: Field): AuthResult {
  return { ok: false, error, field };
}

function rateLimited(e: { status?: number; message: string; code?: string }) {
  return e.status === 429 || e.code === "over_email_send_rate_limit" || /rate limit|security purposes|seconds/i.test(e.message);
}

/** Where email links land if an email ever carries a link instead of a code. */
function confirmUrl(next: string | null) {
  const url = new URL("/auth/confirm", env.siteUrl());
  const safe = safeNext(next, "");
  if (safe) url.searchParams.set("next", safe);
  return url.toString();
}

/* ─── Sign in ──────────────────────────────────────────────────────────── */

export async function signIn(email: string, password: string, next: string | null): Promise<AuthResult> {
  const e = emailSchema.safeParse(email);
  if (!e.success) return fail("Enter a valid email address.", "email");
  if (!password) return fail("Enter your password.", "password");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: e.data, password });
  if (error) {
    if (error.code === "email_not_confirmed") {
      // Send a fresh code so they can finish verifying right here.
      await supabase.auth.resend({ type: "signup", email: e.data, options: { emailRedirectTo: confirmUrl(next) } });
      return {
        ok: false,
        unverified: true,
        email: e.data,
        error: "Verify your email to finish creating your account. We've sent you a new code.",
      };
    }
    if (rateLimited(error)) return fail("Too many attempts. Wait a minute and try again.");
    return fail("That email and password don't match. Check them, or reset your password.", "password");
  }
  redirect(await afterSignIn(next));
}

/** Home (or next), unless the profile still lacks the sign-up details: then ask for them first. */
async function afterSignIn(next: string | null) {
  const target = safeNext(next, "/home");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return target;
  const { data } = await supabase.from("profiles").select("profession").eq("id", user.id).single();
  return data?.profession ? target : `/welcome?next=${encodeURIComponent(target)}`;
}

/* ─── Create account ───────────────────────────────────────────────────── */

export async function signUp(
  name: string,
  details: ProfileDetails,
  email: string,
  password: string,
  next: string | null,
): Promise<AuthResult> {
  const n = name.trim().replace(/\s+/g, " ");
  if (!n) return fail("Enter your name.", "name");
  if (n.length > 80) return fail("Use 80 characters or fewer.", "name");
  const d = parseDetails(details);
  if (!d.ok) return { ok: false, error: "Check the details above.", details: d.errors };
  const e = emailSchema.safeParse(email);
  if (!e.success) return fail("Enter a valid email address.", "email");
  const p = passwordSchema.safeParse(password);
  if (!p.success) return fail(p.error.issues[0].message, "password");

  // An unverified account on this email proves nothing about who made it. Remove it so the
  // person who verifies now gets their own password and details, not a stranger's.
  const admin = createAdminClient();
  const { data: existing } = await admin.from("profiles").select("id").eq("email", e.data).maybeSingle();
  if (existing) {
    const { data: found } = await admin.auth.admin.getUserById(existing.id);
    if (found.user?.email_confirmed_at) {
      return fail("An account with this email already exists. Sign in, or reset your password.", "email");
    }
    if (found.user) await admin.auth.admin.deleteUser(found.user.id);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: e.data,
    password: p.data,
    options: { data: { full_name: n, ...d.data }, emailRedirectTo: confirmUrl(next) },
  });
  if (error) {
    if (error.code === "user_already_exists") return fail("An account with this email already exists. Sign in, or reset your password.", "email");
    if (error.code === "weak_password") return fail(`That password is too weak. ${PASSWORD_RULES}`, "password");
    if (rateLimited(error)) return fail("Too many emails sent just now. Wait a minute and try again.");
    return fail("We couldn't create your account right now. Try again in a moment.");
  }
  // With email verification on, an already-registered address comes back with no identities.
  if (data.user && (data.user.identities?.length ?? 0) === 0) {
    return fail("An account with this email already exists. Sign in, or reset your password.", "email");
  }
  if (data.session) redirect(safeNext(next, "/home"));
  return { ok: true, email: e.data };
}

export async function verifySignup(email: string, token: string, next: string | null): Promise<AuthResult> {
  const code = token.replace(/\D/g, "");
  if (code.length !== 6) return fail("Enter the full 6-digit code.", "code");
  const address = email.trim().toLowerCase();
  const supabase = await createClient();

  const { data, error } = await supabase.auth.verifyOtp({ email: address, token: code, type: "email" });
  if (error || !data.user) return fail("That code is wrong or has expired. Check the latest email, or send a new code.", "code");

  redirect(await afterSignIn(next));
}

export async function resendSignupCode(email: string, next: string | null): Promise<AuthResult> {
  const e = emailSchema.safeParse(email);
  if (!e.success) return fail("Enter a valid email address.", "email");
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({ type: "signup", email: e.data, options: { emailRedirectTo: confirmUrl(next) } });
  if (error) return fail(rateLimited(error) ? "Wait a minute before asking for another code." : "We couldn't send a new code. Try again in a moment.");
  return { ok: true, email: e.data };
}

/* ─── Forgot password ──────────────────────────────────────────────────── */

export async function sendResetCode(email: string): Promise<AuthResult> {
  const e = emailSchema.safeParse(email);
  if (!e.success) return fail("Enter a valid email address.", "email");
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(e.data, { redirectTo: confirmUrl("/reset-password") });
  // Don't reveal whether an account exists; only surface rate limits.
  if (error && rateLimited(error)) return fail("Wait a minute before asking for another code.");
  return { ok: true, email: e.data };
}

export async function verifyResetCode(email: string, token: string): Promise<AuthResult> {
  const code = token.replace(/\D/g, "");
  if (code.length !== 6) return fail("Enter the full 6-digit code.", "code");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code, type: "recovery" });
  if (error || !data.user) return fail("That code is wrong or has expired. Check the latest email, or send a new code.", "code");
  // The code signs them in; next they choose a new password.
  redirect("/reset-password");
}

export async function setNewPassword(password: string, confirm: string): Promise<AuthResult> {
  await requireUser("/reset-password");
  if (!(await recentlyVerifiedByEmail())) {
    return fail("This reset has expired. Ask for a new code to choose a new password.");
  }
  const p = passwordSchema.safeParse(password);
  if (!p.success) return fail(p.error.issues[0].message, "password");
  if (password !== confirm) return fail("The two passwords don't match.", "password");
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: p.data });
  if (error) {
    if (error.code === "same_password") return fail("Choose a password different from your current one.", "password");
    if (error.code === "weak_password") return fail(`That password is too weak. ${PASSWORD_RULES}`, "password");
    return fail("We couldn't update your password. Try again in a moment.");
  }
  redirect("/home?password=updated");
}

/** Saves the profession details (welcome step and Account page). */
export async function saveDetails(details: ProfileDetails, next: string | null): Promise<AuthResult> {
  const profile = await requireUser("/welcome");
  const d = parseDetails(details);
  if (!d.ok) return { ok: false, error: "Check the details above.", details: d.errors };
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ ...d.data, details_updated_at: new Date().toISOString() })
    .eq("id", profile.id);
  if (error) return fail("We couldn't save your details. Try again.");
  if (next !== null) redirect(safeNext(next, "/home"));
  return { ok: true, email: profile.email };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
