"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";

export async function enrollFree(courseId: string, slug: string) {
  const profile = await requireUser(`/courses/${slug}`);
  const supabase = await createClient();
  const { error } = await supabase
    .from("enrollments")
    .insert({ user_id: profile.id, course_id: courseId, source: "free_course" });
  // 23505 = already enrolled; that's fine.
  if (error && error.code !== "23505") throw new Error("Couldn't enroll you in this course. Try again.");
  revalidatePath(`/courses/${slug}`);
  redirect(`/courses/${slug}?welcome=1`);
}

/** Called when a lesson page opens: powers "Continue where you left off". */
export async function recordView(courseId: string, lessonId: string) {
  const profile = await requireUser();
  const supabase = await createClient();
  await supabase.from("lesson_progress").upsert(
    { user_id: profile.id, lesson_id: lessonId, course_id: courseId, last_viewed_at: new Date().toISOString() },
    { onConflict: "user_id,lesson_id", ignoreDuplicates: false },
  );
}

export async function setLessonComplete(courseId: string, lessonId: string, slug: string, complete: boolean) {
  const profile = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.from("lesson_progress").upsert(
    {
      user_id: profile.id,
      lesson_id: lessonId,
      course_id: courseId,
      completed_at: complete ? new Date().toISOString() : null,
      last_viewed_at: new Date().toISOString(),
    },
    { onConflict: "user_id,lesson_id" },
  );
  if (error) return { error: "Couldn't save your progress. Check your connection and try again." };
  revalidatePath(`/courses/${slug}`, "layout");
  revalidatePath("/home");
  return { ok: true };
}
