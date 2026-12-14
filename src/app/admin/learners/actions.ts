"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Failures throw so the admin sees the error page instead of a click that silently did nothing.

export async function grantCourse(userId: string, form: FormData) {
  const admin = await requireAdmin();
  const courseId = String(form.get("course_id") ?? "");
  if (!courseId) return;
  const supabase = await createClient();
  const { error } = await supabase.from("enrollments").upsert(
    { user_id: userId, course_id: courseId, source: "admin_grant", granted_by: admin.id, granted_at: new Date().toISOString(), revoked_at: null, order_id: null },
    { onConflict: "user_id,course_id" },
  );
  if (error) throw new Error(`Couldn't grant access: ${error.message}`);
  revalidatePath(`/admin/learners/${userId}`);
}

export async function revokeCourse(userId: string, courseId: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("enrollments").update({ revoked_at: new Date().toISOString() }).eq("user_id", userId).eq("course_id", courseId);
  if (error) throw new Error(`Couldn't revoke access: ${error.message}`);
  revalidatePath(`/admin/learners/${userId}`);
}

export async function restoreCourse(userId: string, courseId: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("enrollments").update({ revoked_at: null }).eq("user_id", userId).eq("course_id", courseId);
  if (error) throw new Error(`Couldn't restore access: ${error.message}`);
  revalidatePath(`/admin/learners/${userId}`);
}
