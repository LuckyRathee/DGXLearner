import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

/** The signed-in user's profile, or null. Cached per request. */
export const getProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  return (data as Profile | null) ?? null;
});

export async function requireUser(next?: string): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  return profile;
}

/**
 * The admin panel is reached only by typing /admin; nothing in the learner app links to it.
 * Non-admins get a plain 404, so the panel doesn't reveal that it exists.
 */
export async function requireAdmin(): Promise<Profile> {
  const profile = await requireUser("/admin");
  if (profile.role !== "admin") notFound();
  return profile;
}

/** Only allow same-site relative paths as redirect targets. */
export function safeNext(next: string | null | undefined, fallback = "/home"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  return next;
}
