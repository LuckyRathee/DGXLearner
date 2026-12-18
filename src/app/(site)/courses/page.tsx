import type { Metadata } from "next";
import Link from "next/link";
import { getProfile } from "@/lib/auth";
import { getMyEnrollments, getMyProgress, listCourses, progressFor } from "@/lib/data";
import { CourseCard } from "@/components/course-card";
import { SubjectNav, courseSubjects } from "@/components/subject-nav";
import { EmptyState } from "@/components/ui";
import { JsonLd } from "@/components/json-ld";
import { extrasFor } from "@/lib/course-extras";
import { absoluteUrl, breadcrumbJsonLd, pageGraph, pageMetadata, webPageJsonLd } from "@/lib/seo";

const title = "Online Tech Courses in India with Prices";
const description =
  "Compare online courses in AI engineering, full stack, data analysis, DevOps and cybersecurity. Full outlines, prices in rupees and lifetime access.";

export const metadata: Metadata = pageMetadata({ title, description, path: "/courses" });

export default async function CatalogPage({ searchParams }: { searchParams: Promise<{ subject?: string | string[] }> }) {
  const { subject } = await searchParams;
  const profile = await getProfile();
  const all = await listCourses({ status: "published" });
  const [enrollments, progress] = profile
    ? await Promise.all([getMyEnrollments(profile.id), getMyProgress(profile.id)])
    : [[], []];
  const subjects = courseSubjects(all);
  const active = typeof subject === "string" && subjects.includes(subject) ? subject : null;
  const guide = all.flatMap((c) => {
    const chooseIf = extrasFor(c.slug)?.chooseIf;
    return chooseIf ? [{ course: c, chooseIf }] : [];
  });
  const owned = new Set(enrollments.map((e) => e.course_id));

  return (
    <main className="site-container flex flex-col gap-10 pt-8 pb-16 sm:pt-12 sm:pb-24">
      {all.length ? (
        <JsonLd
          data={pageGraph(
            webPageJsonLd({
              path: "/courses",
              type: "CollectionPage",
              name: title,
              description,
              mainEntity: { "@id": `${absoluteUrl("/courses")}#list` },
              dateModified: all.reduce((d, c) => (c.updated_at > d ? c.updated_at : d), all[0].updated_at),
            }),
            breadcrumbJsonLd("/courses", [{ name: "Home", path: "/" }, { name: "Courses", path: "/courses" }]),
            {
              "@type": "ItemList",
              "@id": `${absoluteUrl("/courses")}#list`,
              name: "DGX Learner courses",
              numberOfItems: all.length,
              itemListElement: all.map((c, i) => ({
                "@type": "ListItem",
                position: i + 1,
                url: absoluteUrl(`/courses/${c.slug}`),
                name: c.title,
              })),
            },
          )}
        />
      ) : null}
      <div className="flex flex-col gap-1.5">
        <h1 className="text-display font-semibold tracking-[-0.01em]">Online tech courses</h1>
        <p className="max-w-[68ch] text-muted">
          Online tech courses from DGX Learner, part of DGXai, for learners in India. Each one puts video lessons in a clear order, and you study at your own
          pace. You pay once in rupees and keep access for life. Open a course to see its full outline before you buy.
        </p>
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
      {guide.length > 1 && !active ? (
        <section aria-labelledby="choose" className="flex flex-col gap-5 border-t border-line pt-10">
          <div className="flex flex-col gap-1.5">
            <h2 id="choose" className="text-title font-semibold">How to choose a course</h2>
            <p className="max-w-[68ch] text-ink-2">
              Start with the kind of work you want to do, not the tool you have heard of most. Pick one course and finish it before you start another.
            </p>
          </div>
          <dl className="grid gap-x-10 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
            {guide.map(({ course, chooseIf }) => (
              <div key={course.id} className="flex flex-col gap-1">
                <dt className="font-medium"><Link href={`/courses/${course.slug}`} className="underline underline-offset-2 hover:text-accent-text">{course.title}</Link></dt>
                <dd className="text-ink-2">Choose this if {chooseIf}</dd>
              </div>
            ))}
          </dl>
          <p className="max-w-[68ch] text-ink-2">
            Still not sure? Read <Link href="/blog/how-to-choose-a-tech-career" className="underline underline-offset-2 hover:text-accent-text">how to choose your first tech career path</Link>,
            or check the <Link href="/faq" className="underline underline-offset-2 hover:text-accent-text">common questions</Link>.
          </p>
        </section>
      ) : null}
    </main>
  );
}
