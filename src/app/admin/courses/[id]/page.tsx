import { requireAdmin } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, Cover, LinkButton, StatusLabel } from "@/components/ui";
import { buildCurriculum } from "@/lib/curriculum";
import type { Course, Lesson, Module } from "@/lib/types";
import { CourseForm } from "../course-form";
import { updateCourse } from "../actions";
import { CurriculumBuilder, type AdminItem, type AdminModule } from "./curriculum-builder";
import { DangerZone, PublishSwitch } from "./course-controls";
import { VideoLengths } from "./video-lengths";

export const metadata: Metadata = { title: "Edit course" };

const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default async function EditCoursePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();
  const { data: course } = await supabase.from("courses").select("*").eq("id", id).maybeSingle<Course>();
  if (!course) notFound();

  const [{ data: moduleRows }, { data: lessonRows }, { count: learners }, { count: buyers }] = await Promise.all([
    supabase.from("modules").select("*").eq("course_id", id),
    supabase.from("lessons").select("*, lesson_media(video_id), quiz_questions(count)").eq("course_id", id),
    supabase.from("enrollments").select("user_id", { count: "exact", head: true }).eq("course_id", id).is("revoked_at", null),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("course_id", id).in("status", ["paid", "refunded"]).gt("amount", 0),
  ]);
  type Row = Lesson & { lesson_media: { video_id: string } | null; quiz_questions: { count: number }[] };
  const rows = (lessonRows ?? []) as Row[];
  const byId = new Map(rows.map((l) => [l.id, l]));
  const toItem = (l: Lesson): AdminItem => {
    const r = byId.get(l.id)!;
    return {
      id: l.id,
      kind: l.kind,
      is_intro: l.is_intro,
      title: l.title,
      description: l.description,
      duration_seconds: l.duration_seconds,
      is_preview: l.is_preview,
      pass_percent: l.pass_percent,
      video_id: r.lesson_media?.video_id ?? null,
      question_count: r.quiz_questions?.[0]?.count ?? 0,
    };
  };
  const curriculum = buildCurriculum((moduleRows ?? []) as Module[], rows);
  const modules: AdminModule[] = curriculum.modules.map((n) => ({
    id: n.module.id,
    title: n.module.title,
    description: n.module.description,
    intro: n.intro ? toItem(n.intro) : null,
    items: n.items.map(toItem),
  }));
  const counts = {
    videos: rows.filter((l) => l.kind === "video").length,
    quizzes: rows.filter((l) => l.kind === "quiz").length,
    tests: rows.filter((l) => l.kind === "test").length,
  };

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <nav aria-label="Breadcrumb" className="text-small text-muted">
          <Link href="/admin/courses" className="hover:text-ink">Courses</Link> / {course.title}
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="text-[24px] leading-8 font-semibold tracking-[-0.01em] break-words sm:text-[28px] sm:leading-9">{course.title}</h1>
            <StatusLabel status={course.status} />
          </div>
          <LinkButton href={`/courses/${course.slug}`} variant="secondary" size="sm" target="_blank">Preview ↗</LinkButton>
        </div>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_320px] 2xl:grid-cols-[minmax(0,1fr)_380px] 2xl:gap-12">
        <section aria-label="Course details" className="min-w-0">
          <CourseForm action={updateCourse.bind(null, course.id)} course={course} submitLabel="Save changes" />
        </section>
        <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-8">
          <Card className="flex flex-col gap-4 p-4">
            <PublishSwitch id={course.id} status={course.status} />
            <div className="num flex flex-col gap-1 border-t border-line pt-3 text-small text-muted">
              <span>{learners ?? 0} learners with access · {buyers ?? 0} paid</span>
              <span>Created {date.format(new Date(course.created_at))}</span>
              <span>Updated {date.format(new Date(course.updated_at))}</span>
            </div>
          </Card>
          {!course.thumbnail_url ? (
            <div className="flex flex-col gap-2">
              <span className="text-small font-medium">Cover</span>
              <Cover title={course.title} />
              <span className="text-small text-muted">Generated from the title. Add an image URL to replace it.</span>
            </div>
          ) : null}
        </aside>
      </div>

      <section aria-labelledby="lh" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="lh" className="text-title font-semibold">Course content</h2>
          <span className="num text-small text-muted">
            {modules.length} {modules.length === 1 ? "module" : "modules"} · {counts.videos} videos · {counts.quizzes} quizzes · {counts.tests} graded tests
          </span>
        </div>
        <p className="max-w-[80ch] text-small text-muted">
          Each module can have an intro video, then sub-modules: videos, practice quizzes and graded tests. Drag sub-modules to reorder them inside a module.
          Learners complete the course by watching every video and passing every quiz and test.
        </p>
        <VideoLengths
          courseId={course.id}
          videos={curriculum.ordered
            .filter((l) => l.kind === "video")
            .map((l) => ({ id: l.id, title: l.title, stored: byId.get(l.id)?.lesson_media?.video_id ?? null, seconds: l.duration_seconds }))}
        />
        <CurriculumBuilder courseId={course.id} modules={modules} />
      </section>

      <DangerZone id={course.id} title={course.title} status={course.status} buyers={buyers ?? 0} lessonCount={rows.length} />
    </div>
  );
}
