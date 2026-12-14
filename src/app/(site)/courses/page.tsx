import type { Metadata } from "next";
import { getProfile } from "@/lib/auth";
import { getMyEnrollments, getMyProgress, listCourses, progressFor } from "@/lib/data";
import { CourseCard } from "@/components/course-card";
import { EmptyState } from "@/components/ui";

export const metadata: Metadata = { title: "Courses" };

export default async function CatalogPage() {
  const profile = await getProfile();
  const all = await listCourses({ status: "published" });
  const [enrollments, progress] = profile
    ? await Promise.all([getMyEnrollments(profile.id), getMyProgress(profile.id)])
    : [[], []];
  const owned = new Set(enrollments.map((e) => e.course_id));

  return (
    <main className="site-container flex flex-col gap-10 pt-8 pb-16 sm:pt-12 sm:pb-24">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-display font-semibold tracking-[-0.01em]">Courses</h1>
        <p className="max-w-[60ch] text-muted">Short, practical courses from the DGXAI team. Each one has free preview lessons.</p>
      </div>
      {all.length ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-x-6 gap-y-10">
          {all.map((c, i) => (
            <CourseCard
              key={c.id}
              course={c}
              index={i + 1}
              progress={owned.has(c.id) ? progressFor(c.id, c.lessonCount, progress) : null}
            />
          ))}
        </div>
      ) : (
        <EmptyState title="New courses are on the way" body="Nothing has been published yet. Check back soon." />
      )}
    </main>
  );
}
