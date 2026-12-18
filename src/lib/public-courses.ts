import "server-only";
import { unstable_cache } from "next/cache";
import { PUBLIC_CACHE_SECONDS, PUBLIC_COURSES_TAG } from "@/lib/public-cache";
import { createPublicClient } from "@/lib/supabase/public";
import { brandCourse, brandModule, brandLesson } from "@/lib/brand";
import { buildCurriculum, type Curriculum } from "@/lib/curriculum";
import type { Course, Lesson, Module } from "@/lib/types";

export interface PublicCourse {
  course: Course;
  curriculum: Curriculum;
}

/** The rows behind getPublishedCourses. Throws on any error, so a database problem is never remembered. */
const loadPublished = unstable_cache(
  async (slug: string | null) => {
    const supabase = createPublicClient();
    let q = supabase.from("courses").select("*").eq("status", "published").order("position").order("created_at");
    if (slug) q = q.eq("slug", slug);
    const { data: courses, error } = await q;
    if (error) throw error;
    if (!courses.length) return { courses: [], modules: [], lessons: [] };
    const ids = (courses as Course[]).map((c) => c.id);
    const [modules, lessons] = await Promise.all([
      supabase.from("modules").select("*").in("course_id", ids),
      supabase.from("lessons").select("*").in("course_id", ids),
    ]);
    if (modules.error) throw modules.error;
    if (lessons.error) throw lessons.error;
    return { courses: courses as Course[], modules: modules.data as Module[], lessons: lessons.data as Lesson[] };
  },
  ["published-courses"],
  { tags: [PUBLIC_COURSES_TAG], revalidate: PUBLIC_CACHE_SECONDS },
);

/**
 * Published courses as an anonymous visitor sees them. Never throws: the sitemap, llms.txt and
 * OG images fall back to their static parts if Supabase is unreachable (for example during a build).
 */
export async function getPublishedCourses(slug?: string): Promise<PublicCourse[]> {
  try {
    const { courses, modules, lessons } = await loadPublished(slug ?? null);
    return courses.map((course) => ({
      course: brandCourse(course),
      curriculum: buildCurriculum(
        modules.filter((m) => m.course_id === course.id).map(brandModule),
        lessons.filter((l) => l.course_id === course.id).map(brandLesson),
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
