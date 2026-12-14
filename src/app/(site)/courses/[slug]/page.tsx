import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock, PlayCircle } from "lucide-react";
import { getProfile } from "@/lib/auth";
import { getCourseBySlug, getMyProgress, hasAccess, progressFor } from "@/lib/data";
import { Button, Card, Cover, LinkButton, Progress, cx } from "@/components/ui";
import { formatPrice } from "@/lib/money";
import { formatDuration, formatTotalDuration } from "@/lib/youtube";
import { enrollFree } from "../actions";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ welcome?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCourseBySlug(slug);
  return data ? { title: data.course.title, description: data.course.summary } : { title: "Course not found" };
}

export default async function CoursePage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { welcome } = await searchParams;
  const data = await getCourseBySlug(slug);
  if (!data) notFound();
  const { course, lessons } = data;

  const profile = await getProfile();
  const owns = await hasAccess(profile?.id, course.id, profile?.role === "admin");
  const progressRows = owns && profile ? await getMyProgress(profile.id, course.id) : [];
  const done = new Set(progressRows.filter((p) => p.completed_at).map((p) => p.lesson_id));
  const viewed = new Set(progressRows.map((p) => p.lesson_id));
  const progress = progressFor(course.id, lessons.length, progressRows);
  const totalSeconds = lessons.reduce((s, l) => s + (l.duration_seconds ?? 0), 0);
  const nextLesson = lessons.find((l) => !done.has(l.id)) ?? lessons[0];
  const previews = lessons.filter((l) => l.is_preview);

  return (
    <main className="mx-auto flex max-w-[1120px] flex-col gap-10 px-5 pt-8 pb-24 sm:px-8">
      <Link href={owns ? "/home" : "/courses"} className="text-small text-muted hover:text-ink">
        ← {owns ? "Home" : "All courses"}
      </Link>

      {welcome && owns ? (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[#cfe3d7] bg-success-soft px-5 py-4">
          <p className="font-medium text-success">You&apos;re in. This course is now yours, for life.</p>
          {lessons[0] ? <LinkButton href={`/courses/${slug}/${lessons[0].id}`} size="sm">Start lesson 1 →</LinkButton> : null}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-10">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-8">
          <div className="flex flex-col gap-3">
            <span className="label-mono num text-muted">
              {lessons.length} lessons{totalSeconds ? ` · ${formatTotalDuration(totalSeconds)}` : ""}
              {course.status === "archived" ? " · Archived" : ""}
            </span>
            <h1 className="text-display font-semibold tracking-[-0.01em]">{course.title}</h1>
            {course.summary ? <p className="max-w-[68ch] text-[17px] leading-7 text-ink-2">{course.summary}</p> : null}
          </div>
          {course.description ? (
            <div className="max-w-[68ch] whitespace-pre-line text-ink-2">{course.description}</div>
          ) : null}

          <section aria-labelledby="lessons" className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between">
              <h2 id="lessons" className="text-title font-semibold">Lessons</h2>
              {owns && lessons.length ? (
                <span className="num text-small text-muted">{progress.completed} of {progress.total} complete</span>
              ) : null}
            </div>
            {lessons.length === 0 ? (
              <p className="text-muted">Lessons coming soon.</p>
            ) : (
              <ol className="overflow-hidden rounded-[8px] border border-line bg-surface">
                {lessons.map((l, i) => {
                  const open = owns || (l.is_preview && course.status === "published");
                  const state = done.has(l.id) ? "done" : viewed.has(l.id) ? "viewed" : "todo";
                  const row = (
                    <>
                      {owns ? (
                        <span
                          aria-label={state === "done" ? "Completed" : state === "viewed" ? "Started" : "Not started"}
                          className={cx(
                            "size-2.5 shrink-0 rounded-full border-[1.5px]",
                            state === "done" ? "border-success bg-success" : state === "viewed" ? "border-accent" : "border-faint",
                          )}
                        />
                      ) : open ? (
                        <PlayCircle className="size-4 shrink-0 text-accent" strokeWidth={1.5} aria-hidden="true" />
                      ) : (
                        <Lock className="size-4 shrink-0 text-faint" strokeWidth={1.5} aria-label="Locked" />
                      )}
                      <span className="label-mono num w-6 text-muted">{String(i + 1).padStart(2, "0")}</span>
                      <span className={cx("flex-1 text-[14px] leading-5", !open && "text-muted")}>{l.title}</span>
                      {!owns && l.is_preview ? <span className="label-mono text-[11px] text-accent-text">Free preview</span> : null}
                      <span className="label-mono num text-muted">{formatDuration(l.duration_seconds)}</span>
                    </>
                  );
                  const cls = "flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0";
                  return (
                    <li key={l.id}>
                      {open ? (
                        <Link href={profile ? `/courses/${slug}/${l.id}` : `/login?next=/courses/${slug}/${l.id}`} className={cx(cls, "hover:bg-sunken")}>
                          {row}
                        </Link>
                      ) : (
                        <div className={cls}>{row}</div>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>

        <aside className="flex-[1_1_300px] lg:max-w-[340px]">
          <Card className="sticky top-6 flex flex-col gap-5 p-5">
            {course.thumbnail_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={course.thumbnail_url} alt="" className="aspect-video w-full rounded-[6px] object-cover" />
            ) : (
              <Cover title={course.title} />
            )}
            {owns ? (
              <>
                <div className="flex flex-col gap-2">
                  <Progress value={progress.pct} tone={progress.pct === 100 ? "success" : "accent"} />
                  <span className="num text-small text-muted">{progress.completed} / {progress.total} lessons · {progress.pct}%</span>
                </div>
                {nextLesson ? (
                  <LinkButton href={`/courses/${slug}/${nextLesson.id}`}>
                    {progress.completed === 0 ? "Start course" : progress.pct === 100 ? "Watch again" : "Continue"} →
                  </LinkButton>
                ) : null}
              </>
            ) : course.status !== "published" ? (
              <p className="text-small text-muted">This course is no longer available to buy.</p>
            ) : (
              <>
                <div className="flex items-baseline justify-between">
                  <span className="num font-mono text-[28px] leading-9 font-medium">{formatPrice(course.price)}</span>
                  <span className="label-mono text-muted">Lifetime access</span>
                </div>
                {course.price === 0 ? (
                  profile ? (
                    <form action={enrollFree.bind(null, course.id, slug)}>
                      <Button type="submit" className="w-full">Enroll for free</Button>
                    </form>
                  ) : (
                    <LinkButton href={`/login?next=/courses/${slug}`}>Sign in to enroll</LinkButton>
                  )
                ) : (
                  <LinkButton href={profile ? `/checkout/${slug}` : `/login?next=/checkout/${slug}`}>Buy course</LinkButton>
                )}
                <ul className="flex flex-col gap-1.5 text-small text-muted">
                  <li>{lessons.length} video lessons{totalSeconds ? `, ${formatTotalDuration(totalSeconds)} in total` : ""}</li>
                  {previews.length ? <li>{previews.length} free preview {previews.length === 1 ? "lesson" : "lessons"}</li> : null}
                  <li>Track your progress lesson by lesson</li>
                  {course.price > 0 ? <li>Have a coupon? Apply it at checkout.</li> : null}
                </ul>
              </>
            )}
          </Card>
        </aside>
      </div>
    </main>
  );
}
