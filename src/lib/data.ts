import "server-only";
import { createClient } from "@/lib/supabase/server";
import { brandCourse, brandLesson, brandModule } from "@/lib/brand";
import { buildCurriculum, videoSeconds, type Curriculum } from "@/lib/curriculum";
import type { Course, Enrollment, Lesson, LessonProgress, Module } from "@/lib/types";

export interface CourseSummary extends Course {
  lessonCount: number;
  /** Total video time; 0 until every video has a length. */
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
  let q = supabase.from("courses").select("*, lessons(kind, duration_seconds)").order("position").order("created_at");
  if (opts.status) q = q.eq("status", opts.status);
  const { data } = await q;
  return ((data ?? []) as Array<Course & { lessons: Pick<Lesson, "kind" | "duration_seconds">[] }>).map(({ lessons, ...c }) => ({
    ...brandCourse(c),
    lessonCount: lessons.length,
    totalSeconds: videoSeconds(lessons) ?? 0,
  }));
}

/** A course with its modules. `lessons` is every item in course order (module, intro video, then position). */
export async function getCourseBySlug(slug: string): Promise<{ course: Course; lessons: Lesson[]; curriculum: Curriculum } | null> {
  const supabase = await createClient();
  const { data: course } = await supabase.from("courses").select("*").eq("slug", slug).maybeSingle<Course>();
  if (!course) return null;
  return { course: brandCourse(course), ...(await getCurriculum(course.id)) };
}

export async function getCurriculum(courseId: string): Promise<{ lessons: Lesson[]; curriculum: Curriculum }> {
  const supabase = await createClient();
  const [{ data: modules }, { data: lessons }] = await Promise.all([
    supabase.from("modules").select("*").eq("course_id", courseId),
    supabase.from("lessons").select("*").eq("course_id", courseId),
  ]);
  const curriculum = buildCurriculum(((modules ?? []) as Module[]).map(brandModule), ((lessons ?? []) as Lesson[]).map(brandLesson));
  return { lessons: curriculum.ordered, curriculum };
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
