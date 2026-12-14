import "server-only";
import { createPublicClient } from "@/lib/supabase/public";
import { buildCurriculum, type Curriculum } from "@/lib/curriculum";
import type { Course, Lesson, Module } from "@/lib/types";

export interface PublicCourse {
  course: Course;
  curriculum: Curriculum;
}

/**
 * Published courses as an anonymous visitor sees them. Never throws: the sitemap, llms.txt and
 * OG images fall back to their static parts if Supabase is unreachable (for example during a build).
 */
export async function getPublishedCourses(slug?: string): Promise<PublicCourse[]> {
  try {
    const supabase = createPublicClient();
    let q = supabase.from("courses").select("*").eq("status", "published").order("position").order("created_at");
    if (slug) q = q.eq("slug", slug);
    const { data: courses, error } = await q;
    if (error || !courses?.length) return [];
    const ids = (courses as Course[]).map((c) => c.id);
    const [{ data: modules }, { data: lessons }] = await Promise.all([
      supabase.from("modules").select("*").in("course_id", ids),
      supabase.from("lessons").select("*").in("course_id", ids),
    ]);
    return (courses as Course[]).map((course) => ({
      course,
      curriculum: buildCurriculum(
        ((modules ?? []) as Module[]).filter((m) => m.course_id === course.id),
        ((lessons ?? []) as Lesson[]).filter((l) => l.course_id === course.id),
      ),
    }));
  } catch (err) {
    console.error("getPublishedCourses failed", err);
    return [];
  }
}

export async function getPublishedCourse(slug: string): Promise<PublicCourse | null> {
  return (await getPublishedCourses(slug))[0] ?? null;
}
