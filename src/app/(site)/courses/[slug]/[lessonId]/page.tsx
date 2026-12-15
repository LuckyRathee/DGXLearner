import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getCourseBySlug, getMyProgress, getVideo, hasAccess, progressFor } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { videosLeftBefore } from "@/lib/curriculum";
import { CurriculumList } from "@/components/curriculum-list";
import { Progress } from "@/components/ui";
import { formatDuration } from "@/lib/youtube";
import { noIndex } from "@/lib/seo";
import type { Lesson, QuizOption, QuizQuestion, WatchState } from "@/lib/types";
import { LessonActions, RecordView } from "./lesson-actions";
import { QuizRunner, type RunnerQuestion } from "./quiz-runner";
import { TrackedPlayer, WatchProvider } from "./tracked-player";
import { initialWatchStatus } from "./watch-status";

type Props = { params: Promise<{ slug: string; lessonId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, lessonId } = await params;
  const data = await getCourseBySlug(slug);
  const lesson = data?.lessons.find((l) => l.id === lessonId);
  // Lesson players are for signed-in learners only: keep them out of search results.
  return { title: lesson ? `${lesson.title} · ${data!.course.title}` : "Lesson", robots: noIndex };
}

export default async function LessonPage({ params }: Props) {
  const { slug, lessonId } = await params;
  const profile = await requireUser(`/courses/${slug}/${lessonId}`);
  const data = await getCourseBySlug(slug);
  if (!data) notFound();
  const { course, lessons, curriculum } = data;
  const index = lessons.findIndex((l) => l.id === lessonId);
  if (index < 0) notFound();
  const lesson = lessons[index];

  const owns = await hasAccess(profile.id, course.id, profile.role === "admin");
  const isPreview = lesson.kind === "video" && lesson.is_preview && course.status === "published";
  if (!owns && !isPreview) redirect(`/courses/${slug}`);

  const progressRows = owns ? await getMyProgress(profile.id, course.id) : [];
  const done = new Set(progressRows.filter((p) => p.completed_at).map((p) => p.lesson_id));
  const viewed = new Set(progressRows.map((p) => p.lesson_id));
  const progress = progressFor(course.id, lessons.length, progressRows);

  // Non-owners only move between free preview videos.
  const reachable = (l: Lesson) => owns || (l.kind === "video" && l.is_preview && course.status === "published");
  const prev = [...lessons.slice(0, index)].reverse().find(reachable) ?? null;
  const next = lessons.slice(index + 1).find(reachable) ?? null;
  const href = (l: Lesson | null) => (l ? `/courses/${slug}/${l.id}` : null);

  const moduleIndex = curriculum.modules.findIndex((n) => n.module.id === lesson.module_id);
  const node = curriculum.modules[moduleIndex];
  const itemLabel = lesson.is_intro ? "Intro" : `${moduleIndex + 1}.${(node?.items.indexOf(lesson) ?? 0) + 1}`;
  const kindLabel = lesson.kind === "quiz" ? "Practice quiz" : lesson.kind === "test" ? "Graded test" : "Video";

  const topBar = (
    <div className="flex h-12 items-center justify-between gap-4 border-b border-line px-4 sm:h-14 sm:gap-6 sm:px-6">
      <Link href={`/courses/${slug}`} className="min-w-0 truncate text-[14px] font-medium hover:text-accent-text sm:text-[15px]">
        ← {course.title}
      </Link>
      {owns ? (
        <div className="flex shrink-0 items-center gap-3">
          <div className="w-28 max-md:hidden"><Progress value={progress.pct} tone={progress.pct === 100 ? "success" : "accent"} /></div>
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
  );

  const heading = (
    <div className="flex flex-col gap-1.5">
      <span className="label-mono num text-muted">
        {node ? `Module ${String(moduleIndex + 1).padStart(2, "0")} · ${itemLabel} · ` : ""}
        {kindLabel}
        {lesson.duration_seconds != null ? ` · ${formatDuration(lesson.duration_seconds)}` : ""}
      </span>
      <h1 className="text-[22px] leading-7 font-semibold tracking-[-0.01em] break-words sm:text-[28px] sm:leading-9">{lesson.title}</h1>
    </div>
  );

  const actions = (
    <LessonActions
      slug={slug}
      kind={lesson.kind}
      completed={done.has(lesson.id)}
      canTrack={owns}
      nextHref={href(next)}
      prevHref={href(prev)}
    />
  );

  let content: React.ReactNode;
  if (lesson.kind === "video") {
    const video = await getVideo(lesson.id);
    const watched = (progressRows.find((p) => p.lesson_id === lesson.id)?.watched ?? {}) as WatchState;
    content = (
      <WatchProvider initial={initialWatchStatus(video?.video_id ?? null, watched, done.has(lesson.id))}>
        <div className="bg-theater sm:p-6 lg:p-8">
          <div className="player-width mx-auto aspect-video overflow-hidden bg-theater-2 sm:rounded-[4px]">
            {video?.provider === "youtube" ? (
              <TrackedPlayer
                key={lesson.id}
                stored={video.video_id}
                title={lesson.title}
                courseId={course.id}
                lessonId={lesson.id}
                slug={slug}
                track={owns}
                initialWatched={watched}
                alreadyDone={done.has(lesson.id)}
              />
            ) : (
              <div className="flex size-full items-center justify-center p-6 text-center text-small text-[#a3a39e]">
                This video isn&apos;t available yet.
              </div>
            )}
          </div>
        </div>
        <div className="player-width mx-auto flex flex-col gap-5 px-4 py-6 sm:box-content sm:gap-6 sm:px-8 sm:py-8">
          {heading}
          {lesson.description ? <p className="max-w-[72ch] whitespace-pre-line text-ink-2">{lesson.description}</p> : null}
          {actions}
        </div>
      </WatchProvider>
    );
  } else {
    const supabase = await createClient();
    const [{ data: qs }, { data: attempts }, { data: usedToday }] = await Promise.all([
      supabase.from("quiz_questions").select("*, quiz_options(*)").eq("lesson_id", lesson.id).order("position").order("created_at"),
      supabase
        .from("quiz_attempts")
        .select("id, percent, passed, created_at")
        .eq("lesson_id", lesson.id)
        .eq("user_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(20),
      lesson.kind === "test" ? supabase.rpc("test_attempts_today", { p_lesson: lesson.id }) : Promise.resolve({ data: null }),
    ]);
    const questions: RunnerQuestion[] = ((qs ?? []) as Array<QuizQuestion & { quiz_options: QuizOption[] }>).map((q) => ({
      id: q.id,
      kind: q.kind,
      prompt: q.prompt,
      points: q.points,
      options: [...q.quiz_options].sort((a, b) => a.position - b.position).map((o) => ({ id: o.id, label: o.label })),
    }));
    const lockedBy =
      lesson.kind === "test" && !done.has(lesson.id)
        ? videosLeftBefore(lessons, lesson.id, done).map((l) => ({ id: l.id, title: l.title }))
        : [];
    content = (
      <div className="mx-auto flex w-full max-w-[880px] flex-col gap-6 px-4 py-6 sm:px-8 sm:py-10 2xl:max-w-[1040px]">
        {heading}
        {lesson.description ? <p className="max-w-[72ch] whitespace-pre-line text-ink-2">{lesson.description}</p> : null}
        <QuizRunner
          key={lesson.id}
          lessonId={lesson.id}
          slug={slug}
          kind={lesson.kind}
          passPercent={lesson.pass_percent}
          questions={questions}
          history={(attempts ?? []) as Array<{ id: string; percent: number; passed: boolean; created_at: string }>}
          lockedBy={lockedBy}
          attemptsLeftToday={lesson.kind === "test" ? Math.max(0, 2 - Number(usedToday ?? 0)) : null}
          passed={done.has(lesson.id)}
        />
        {actions}
      </div>
    );
  }

  return (
    <main className="flex flex-col">
      <RecordView courseId={course.id} lessonId={lesson.id} enabled={owns} />
      {topBar}

      {/* Below 1024px the course outline follows the content; from 1024px it is a right-hand column. */}
      <div className="grid items-start lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px] 2xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0">{content}</div>

        <aside aria-label="Course content" className="self-stretch border-t border-line bg-surface lg:border-t-0 lg:border-l">
          <div className="lg:sticky lg:top-16 lg:max-h-[calc(100dvh-4rem)] lg:overflow-y-auto">
            <div className="flex items-baseline justify-between px-5 pt-5">
              <span className="label-mono font-medium">Course content</span>
              {owns ? <span className="num text-small text-muted">{progress.completed} of {progress.total} done</span> : null}
            </div>
            <div className="px-2 pb-4">
              <CurriculumList
                curriculum={curriculum}
                slug={slug}
                owns={owns}
                signedIn
                done={done}
                viewed={viewed}
                currentId={lesson.id}
                canOpen={reachable}
                variant="sidebar"
              />
            </div>
          </div>
        </aside>
      </div>
      {/* Room for the phone action bar. */}
      <div aria-hidden="true" className="h-[calc(76px+env(safe-area-inset-bottom))] sm:hidden" />
    </main>
  );
}
