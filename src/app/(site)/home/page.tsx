import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getCurriculum, getMyEnrollments, getMyProgress, listCourses, progressFor } from "@/lib/data";
import { CourseCard } from "@/components/course-card";
import { Card, Cover, EmptyState, LinkButton, Progress } from "@/components/ui";
import { formatPrice } from "@/lib/money";
import { formatDuration, formatTotalDuration } from "@/lib/youtube";
import type { Lesson } from "@/lib/types";
import { noIndex } from "@/lib/seo";

export const metadata: Metadata = { title: "Home", robots: noIndex };

function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date()));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default async function HomePage() {
  const profile = await requireUser("/home");
  if (!profile.profession) redirect("/welcome?next=/home");
  const [courses, enrollments, progress] = await Promise.all([
    listCourses(),
    getMyEnrollments(profile.id),
    getMyProgress(profile.id),
  ]);

  const isAdmin = profile.role === "admin";
  const ownedIds = new Set(enrollments.map((e) => e.course_id));
  const indexOf = new Map(courses.map((c, i) => [c.id, i + 1]));
  const owned = courses.filter((c) => ownedIds.has(c.id));
  const explore = courses.filter((c) => !ownedIds.has(c.id) && c.status === "published");

  // Continue where you left off: the most recently viewed lesson in a course you own.
  const latest = progress
    .filter((p) => ownedIds.has(p.course_id) || isAdmin)
    .sort((a, b) => b.last_viewed_at.localeCompare(a.last_viewed_at))[0];
  let resume: { lesson: Lesson; number: number; courseTitle: string; slug: string; pct: number; completed: number; total: number; index?: number } | null = null;
  if (latest) {
    const course = courses.find((c) => c.id === latest.course_id);
    if (course) {
      const { lessons: list } = await getCurriculum(course.id);
      const doneIds = new Set(progress.filter((p) => p.course_id === course.id && p.completed_at).map((p) => p.lesson_id));
      const lastIdx = list.findIndex((l) => l.id === latest.lesson_id);
      // Resume the viewed lesson if unfinished, otherwise the next unfinished one.
      let target = lastIdx >= 0 && !doneIds.has(list[lastIdx].id) ? lastIdx : list.findIndex((l, i) => i > lastIdx && !doneIds.has(l.id));
      if (target < 0) target = list.findIndex((l) => !doneIds.has(l.id));
      if (target >= 0) {
        const p = progressFor(course.id, list.length, progress);
        resume = { lesson: list[target], number: target + 1, courseTitle: course.title, slug: course.slug, pct: p.pct, completed: p.completed, total: p.total, index: indexOf.get(course.id) };
      }
    }
  }

  const lessonsDone = progress.filter((p) => p.completed_at).length;
  const inProgress = owned.filter((c) => {
    const p = progressFor(c.id, c.lessonCount, progress);
    return p.completed > 0 && p.completed < p.total;
  }).length;
  const firstName = profile.full_name?.split(" ")[0];

  return (
    <main className="site-container flex flex-col gap-10 sm:gap-14 pt-8 pb-16 sm:pt-12 sm:pb-24">
      <section className="flex flex-col gap-1.5">
        <h1 className="text-display font-semibold tracking-[-0.01em]">
          {greeting()}{firstName ? `, ${firstName}` : ""}
        </h1>
        <p className="num text-muted">
          {owned.length === 0
            ? "Pick a course to get started."
            : `${inProgress} ${inProgress === 1 ? "course" : "courses"} in progress · ${lessonsDone} ${lessonsDone === 1 ? "item" : "items"} completed`}
        </p>
      </section>

      {resume ? (
        <section aria-labelledby="continue" className="flex flex-col gap-3">
          <h2 id="continue" className="label-mono font-medium text-muted">Continue where you left off</h2>
          <Card className="grid gap-4 p-3 sm:p-4 md:grid-cols-[minmax(240px,380px)_minmax(0,1fr)] md:gap-8">
            <Cover index={resume.index} title={resume.courseTitle} size="lg" />
            <div className="flex min-w-0 flex-col justify-between gap-5 px-1 pb-1 md:py-2 md:pr-2 md:pl-0">
              <div className="flex flex-col gap-1.5">
                <span className="label-mono num text-muted">
                  {resume.lesson.kind === "quiz" ? "Practice quiz" : resume.lesson.kind === "test" ? "Graded test" : "Up next"}{resume.lesson.duration_seconds != null ? ` · ${formatDuration(resume.lesson.duration_seconds)}` : ""}
                </span>
                <span className="text-title font-semibold">{resume.lesson.title}</span>
                <span className="text-muted">{resume.courseTitle}</span>
              </div>
              <div className="flex flex-col gap-3">
                <Progress value={resume.pct} />
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                  <span className="num text-small text-muted">
                    {resume.completed} / {resume.total} done · {resume.pct}%
                  </span>
                  <LinkButton href={`/courses/${resume.slug}/${resume.lesson.id}`} className="max-sm:w-full">Resume →</LinkButton>
                </div>
              </div>
            </div>
          </Card>
        </section>
      ) : null}

      <section className="flex flex-col gap-5">
        <div className="flex items-baseline justify-between">
          <h2 className="text-title font-semibold">Your courses</h2>
          {owned.length ? <Link href="/courses" className="text-small text-muted hover:text-ink">All courses →</Link> : null}
        </div>
        {owned.length ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-6">
            {owned.map((c) => (
              <CourseCard key={c.id} course={c} index={indexOf.get(c.id)} progress={progressFor(c.id, c.lessonCount, progress)} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="You don't own any courses yet"
            body="Browse the catalog below. Every course has free preview lessons you can watch first."
          />
        )}
      </section>

      {explore.length ? (
        <section className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-title font-semibold">{owned.length ? "More from DGXAI" : "Explore courses"}</h2>
            <Link href="/courses" className="text-small text-muted hover:text-ink">Browse catalog →</Link>
          </div>
          <ul className="border-t border-line">
            {explore.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/courses/${c.slug}`}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-1 border-b border-line py-4 hover:bg-surface/60 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto_5rem] md:gap-x-6"
                >
                  <span className="font-medium">{c.title}</span>
                  <span className="num text-right font-mono text-[14px] font-medium md:order-last">{formatPrice(c.price)}</span>
                  <span className="col-span-2 text-small text-muted md:col-span-1">{c.summary}</span>
                  <span className="label-mono num col-span-2 text-muted md:col-span-1">
                    {c.lessonCount} lessons{c.totalSeconds ? ` · ${formatTotalDuration(c.totalSeconds)}` : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
