import type { Metadata } from "next";
import { getProfile } from "@/lib/auth";
import { getMyEnrollments, getMyProgress, listCourses, progressFor } from "@/lib/data";
import { CourseCard } from "@/components/course-card";
import { SubjectNav, courseSubjects } from "@/components/subject-nav";
import { EmptyState } from "@/components/ui";
import { JsonLd } from "@/components/json-ld";
import { absoluteUrl, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Tech courses",
  description:
    "Browse DGXLearner's practical tech courses from DGXAI, starting with AI engineering. Full outlines, free preview lessons, prices in rupees and lifetime access.",
  path: "/courses",
});

export default async function CatalogPage({ searchParams }: { searchParams: Promise<{ subject?: string | string[] }> }) {
  const { subject } = await searchParams;
  const profile = await getProfile();
  const all = await listCourses({ status: "published" });
  const [enrollments, progress] = profile
    ? await Promise.all([getMyEnrollments(profile.id), getMyProgress(profile.id)])
    : [[], []];
  const subjects = courseSubjects(all);
  const active = typeof subject === "string" && subjects.includes(subject) ? subject : null;
  const owned = new Set(enrollments.map((e) => e.course_id));

  return (
    <main className="site-container flex flex-col gap-10 pt-8 pb-16 sm:pt-12 sm:pb-24">
      {all.length ? (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "DGXLearner courses",
            itemListElement: all.map((c, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: absoluteUrl(`/courses/${c.slug}`),
              name: c.title,
            })),
          }}
        />
      ) : null}
      <div className="flex flex-col gap-1.5">
        <h1 className="text-display font-semibold tracking-[-0.01em]">Courses</h1>
        <p className="max-w-[60ch] text-muted">Practical tech courses from the DGXAI team. Open one to see its full outline.</p>
      </div>
      <SubjectNav subjects={subjects} active={active} />
      {all.length ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-x-6 gap-y-10">
          {all.map((c, i) => active && c.subject !== active ? null : (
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
