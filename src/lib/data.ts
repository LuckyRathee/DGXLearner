import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Course, Enrollment, Lesson, LessonProgress } from "@/lib/types";

export interface CourseSummary extends Course {
  lessonCount: number;
  totalSeconds: number;
}

export interface CourseProgress {
  completed: number;
  total: number;
  pct: number;
}

/** Courses visible to the current viewer (RLS decides), with lesson counts. */
export async function listCourses(opts: { status?: "published" } = {}): Promise<CourseSummary[]> {
  const supabase = await createClient();
  let q = supabase.from("courses").select("*, lessons(duration_seconds)").order("position").order("created_at");
  if (opts.status) q = q.eq("status", opts.status);
  const { data } = await q;
  return ((data ?? []) as Array<Course & { lessons: { duration_seconds: number | null }[] }>).map(({ lessons, ...c }) => ({
    ...c,
    lessonCount: lessons.length,
    totalSeconds: lessons.reduce((s, l) => s + (l.duration_seconds ?? 0), 0),
  }));
}

export async function getCourseBySlug(slug: string): Promise<{ course: Course; lessons: Lesson[] } | null> {
  const supabase = await createClient();
  const { data: course } = await supabase.from("courses").select("*").eq("slug", slug).maybeSingle<Course>();
  if (!course) return null;
  const { data: lessons } = await supabase.from("lessons").select("*").eq("course_id", course.id).order("position");
  return { course, lessons: (lessons ?? []) as Lesson[] };
}

export async function getMyEnrollments(userId: string): Promise<Enrollment[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("enrollments").select("*").eq("user_id", userId).is("revoked_at", null);
  return (data ?? []) as Enrollment[];
}

export async function hasAccess(userId: string | null | undefined, courseId: string, isAdmin = false): Promise<boolean> {
  if (!userId) return false;
  if (isAdmin) return true;
  const supabase = await createClient();
  const { data } = await supabase
    .from("enrollments")
    .select("course_id")
    .eq("user_id", userId)
    .eq("course_id", courseId)
    .is("revoked_at", null)
    .maybeSingle();
  return !!data;
}

export async function getMyProgress(userId: string, courseId?: string): Promise<LessonProgress[]> {
  const supabase = await createClient();
  let q = supabase.from("lesson_progress").select("*").eq("user_id", userId);
  if (courseId) q = q.eq("course_id", courseId);
  const { data } = await q;
  return (data ?? []) as LessonProgress[];
}

export function progressFor(courseId: string, lessonCount: number, rows: LessonProgress[]): CourseProgress {
  const completed = rows.filter((r) => r.course_id === courseId && r.completed_at).length;
  const total = lessonCount;
  return { completed: Math.min(completed, total), total, pct: total ? Math.round((Math.min(completed, total) / total) * 100) : 0 };
}

export async function getVideo(lessonId: string): Promise<{ provider: string; video_id: string } | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("lesson_media").select("provider, video_id").eq("lesson_id", lessonId).maybeSingle();
  return data;
}
