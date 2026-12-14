"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth";
import { env } from "@/lib/env";

const emailSchema = z.string().trim().toLowerCase().email();

export async function sendCode(email: string, next: string | null = null): Promise<{ ok: true; email: string } | { ok: false; error: string }> {
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success) return { ok: false, error: "Enter a valid email address." };

  // The email carries a code; if it carries a link instead (default template), the link lands on /auth/confirm.
  const confirm = new URL("/auth/confirm", env.siteUrl());
  const safe = safeNext(next, "");
  if (safe) confirm.searchParams.set("next", safe);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: { shouldCreateUser: true, emailRedirectTo: confirm.toString() },
  });
  if (error) {
    if (error.status === 429 || /rate|seconds/i.test(error.message)) {
      return { ok: false, error: "Too many codes requested. Wait a minute and try again." };
    }
    return { ok: false, error: "We couldn't send a code right now. Try again in a moment." };
  }
  return { ok: true, email: parsed.data };
}

export async function verifyCode(email: string, token: string, next: string | null): Promise<{ error: string } | void> {
  const code = token.replace(/\D/g, "");
  if (code.length < 6) return { error: "Enter the full code from your email." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code, type: "email" });
  if (error || !data.user) return { error: "That code is wrong or has expired. Check the latest email or request a new code." };

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
  const fallback = profile?.role === "admin" ? "/admin" : "/home";
  redirect(safeNext(next, fallback));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
