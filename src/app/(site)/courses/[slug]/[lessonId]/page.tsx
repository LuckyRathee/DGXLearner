import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getCourseBySlug, getMyProgress, getVideo, hasAccess, progressFor } from "@/lib/data";
import { Progress, cx } from "@/components/ui";
import { formatDuration, youTubeEmbedUrl } from "@/lib/youtube";
import { LessonActions, RecordView } from "./lesson-actions";

type Props = { params: Promise<{ slug: string; lessonId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, lessonId } = await params;
  const data = await getCourseBySlug(slug);
  const lesson = data?.lessons.find((l) => l.id === lessonId);
  return { title: lesson ? `${lesson.title} · ${data!.course.title}` : "Lesson" };
}

export default async function LessonPage({ params }: Props) {
  const { slug, lessonId } = await params;
  const profile = await requireUser(`/courses/${slug}/${lessonId}`);
  const data = await getCourseBySlug(slug);
  if (!data) notFound();
  const { course, lessons } = data;
  const index = lessons.findIndex((l) => l.id === lessonId);
  if (index < 0) notFound();
  const lesson = lessons[index];

  const owns = await hasAccess(profile.id, course.id, profile.role === "admin");
  const isPreview = lesson.is_preview && course.status === "published";
  if (!owns && !isPreview) redirect(`/courses/${slug}`);

  const [video, progressRows] = await Promise.all([getVideo(lesson.id), owns ? getMyProgress(profile.id, course.id) : []]);
  const done = new Set(progressRows.filter((p) => p.completed_at).map((p) => p.lesson_id));
  const viewed = new Set(progressRows.map((p) => p.lesson_id));
  const progress = progressFor(course.id, lessons.length, progressRows);

  // Non-owners only move between preview lessons.
  const reachable = (i: number) => owns || (lessons[i]?.is_preview ?? false);
  let prev: number | null = null;
  for (let i = index - 1; i >= 0; i--) if (reachable(i)) { prev = i; break; }
  let next: number | null = null;
  for (let i = index + 1; i < lessons.length; i++) if (reachable(i)) { next = i; break; }
  const href = (i: number | null) => (i == null ? null : `/courses/${slug}/${lessons[i].id}`);

  return (
    <main className="flex flex-col">
      <RecordView courseId={course.id} lessonId={lesson.id} enabled={owns} />
      <div className="flex h-12 items-center justify-between gap-4 border-b border-line px-4 sm:h-14 sm:gap-6 sm:px-6">
        <Link href={`/courses/${slug}`} className="min-w-0 truncate text-[14px] font-medium hover:text-accent-text sm:text-[15px]">
          ← {course.title}
        </Link>
        {owns ? (
          <div className="flex shrink-0 items-center gap-3">
            <div className="w-28 max-md:hidden"><Progress value={progress.pct} /></div>
            <span className="label-mono num text-muted">
              <span className="max-sm:hidden">{progress.completed} / {progress.total} · </span>
              {progress.pct}%
            </span>
          </div>
        ) : (
          <Link href={`/courses/${slug}`} className="label-mono shrink-0 text-accent-text hover:underline">
            <span className="max-sm:hidden">Free preview · </span>Buy course
          </Link>
        )}
      </div>

      {/* Below 1024px the lesson list follows the content; from 1024px it is a right-hand column. */}
      <div className="grid items-start lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px] 2xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0">
          <div className="bg-theater sm:p-6 lg:p-8">
            <div className="player-width mx-auto aspect-video overflow-hidden bg-theater-2 sm:rounded-[4px]">
              {video?.provider === "youtube" ? (
                <iframe
                  src={youTubeEmbedUrl(video.video_id)}
                  title={lesson.title}
                  className="size-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              ) : (
                <div className="flex size-full items-center justify-center p-6 text-center text-small text-[#a3a39e]">
                  This lesson&apos;s video isn&apos;t available yet.
                </div>
              )}
            </div>
          </div>

          <div className="player-width mx-auto flex flex-col gap-5 px-4 py-6 sm:box-content sm:gap-6 sm:px-8 sm:py-8">
            <div className="flex flex-col gap-1.5">
              <span className="label-mono num text-muted">
                Lesson {String(index + 1).padStart(2, "0")} of {lessons.length} · {formatDuration(lesson.duration_seconds)}
              </span>
              <h1 className="text-[22px] leading-7 font-semibold tracking-[-0.01em] break-words sm:text-[28px] sm:leading-9">{lesson.title}</h1>
            </div>
            {lesson.description ? <p className="max-w-[68ch] whitespace-pre-line text-ink-2">{lesson.description}</p> : null}
            <LessonActions
              courseId={course.id}
              lessonId={lesson.id}
              slug={slug}
              completed={done.has(lesson.id)}
              canTrack={owns}
              nextHref={href(next)}
              prevHref={href(prev)}
            />
          </div>
        </div>

        <aside aria-label="Lessons" className="self-stretch border-t border-line bg-surface lg:border-t-0 lg:border-l">
          <div className="lg:sticky lg:top-16 lg:max-h-[calc(100dvh-4rem)] lg:overflow-y-auto">
          <div className="flex items-baseline justify-between px-5 pt-5 pb-3">
            <span className="label-mono font-medium">Lessons</span>
            {owns ? <span className="num text-small text-muted">{progress.completed} of {progress.total} complete</span> : null}
          </div>
          <ol className="px-2 pb-4">
            {lessons.map((l, i) => {
              const current = l.id === lesson.id;
              const open = reachable(i);
              const state = done.has(l.id) ? "done" : current ? "current" : viewed.has(l.id) ? "viewed" : "todo";
              const inner = (
                <>
                  {open ? (
                    <span
                      aria-label={state === "done" ? "Completed" : state === "current" ? "Current lesson" : "Not completed"}
                      className={cx(
                        "size-2.5 shrink-0 rounded-full border-[1.5px]",
                        state === "done" && "border-success bg-success",
                        state === "current" && "border-accent",
                        (state === "viewed" || state === "todo") && "border-faint",
                      )}
                    />
                  ) : (
                    <Lock className="size-3 shrink-0 text-faint" strokeWidth={1.5} aria-label="Locked" />
                  )}
                  <span className="label-mono num w-5 shrink-0 text-muted">{String(i + 1).padStart(2, "0")}</span>
                  <span className={cx("min-w-0 flex-1 text-[14px] leading-5", current && "font-semibold", !open && "text-muted")}>{l.title}</span>
                  <span className="label-mono num shrink-0 text-muted">{formatDuration(l.duration_seconds)}</span>
                </>
              );
              const cls = cx("flex min-h-12 items-center gap-3 rounded-[6px] px-3 py-2.5", current && "bg-sunken");
              return (
                <li key={l.id}>
                  {open ? (
                    <Link href={`/courses/${slug}/${l.id}`} aria-current={current ? "page" : undefined} className={cx(cls, !current && "hover:bg-sunken")}>
                      {inner}
                    </Link>
                  ) : (
                    <div className={cls}>{inner}</div>
                  )}
                </li>
              );
            })}
          </ol>
          </div>
        </aside>
      </div>
      {/* Room for the phone action bar. */}
      <div aria-hidden="true" className="h-[calc(76px+env(safe-area-inset-bottom))] sm:hidden" />
    </main>
  );
}
