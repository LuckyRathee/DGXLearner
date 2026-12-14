import { requireAdmin } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, Cover, LinkButton, StatusLabel } from "@/components/ui";
import type { Course, Lesson } from "@/lib/types";
import { CourseForm } from "../course-form";
import { updateCourse } from "../actions";
import { LessonsManager, type AdminLesson } from "./lessons-manager";
import { DangerZone, PublishSwitch } from "./course-controls";

export const metadata: Metadata = { title: "Edit course" };

const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default async function EditCoursePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();
  const { data: course } = await supabase.from("courses").select("*").eq("id", id).maybeSingle<Course>();
  if (!course) notFound();

  const [{ data: lessonRows }, { count: learners }, { count: buyers }] = await Promise.all([
    supabase.from("lessons").select("*, lesson_media(video_id)").eq("course_id", id).order("position"),
    supabase.from("enrollments").select("user_id", { count: "exact", head: true }).eq("course_id", id).is("revoked_at", null),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("course_id", id).in("status", ["paid", "refunded"]).gt("amount", 0),
  ]);
  const lessons: AdminLesson[] = ((lessonRows ?? []) as Array<Lesson & { lesson_media: { video_id: string } | null }>).map((l) => ({
    id: l.id,
    title: l.title,
    description: l.description,
    duration_seconds: l.duration_seconds,
    is_preview: l.is_preview,
    video_id: l.lesson_media?.video_id ?? null,
  }));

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
        <div className="flex items-baseline justify-between">
          <h2 id="lh" className="text-title font-semibold">
            Lessons <span className="font-mono text-[14px] font-normal text-muted">{lessons.length}</span>
          </h2>
          {lessons.length > 1 ? <span className="text-small text-muted">Drag to reorder</span> : null}
        </div>
        <LessonsManager courseId={course.id} lessons={lessons} />
      </section>

      <DangerZone id={course.id} title={course.title} status={course.status} buyers={buyers ?? 0} lessonCount={lessons.length} />
    </div>
  );
}
