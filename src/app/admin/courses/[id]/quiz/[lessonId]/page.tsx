import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui";
import { formatDuration } from "@/lib/youtube";
import type { Course, Lesson, QuizOption, QuizQuestion } from "@/lib/types";
import { AssessmentSettings, QuestionList, type EditableQuestion } from "./question-editor";

export const metadata: Metadata = { title: "Edit questions" };

export default async function QuizEditorPage({ params }: { params: Promise<{ id: string; lessonId: string }> }) {
  await requireAdmin();
  const { id, lessonId } = await params;
  const supabase = await createClient();
  const [{ data: course }, { data: lesson }] = await Promise.all([
    supabase.from("courses").select("id, title").eq("id", id).maybeSingle<Pick<Course, "id" | "title">>(),
    supabase.from("lessons").select("*, modules(title)").eq("id", lessonId).eq("course_id", id).maybeSingle<Lesson & { modules: { title: string } | null }>(),
  ]);
  if (!course || !lesson || lesson.kind === "video") notFound();

  const { data: qs } = await supabase
    .from("quiz_questions")
    .select("*, quiz_options(*), quiz_keys(correct_option_ids, accepted_answers, explanation)")
    .eq("lesson_id", lessonId)
    .order("position")
    .order("created_at");
  type Row = QuizQuestion & {
    quiz_options: QuizOption[];
    quiz_keys: { correct_option_ids: string[]; accepted_answers: string[]; explanation: string } | null;
  };
  const questions: EditableQuestion[] = ((qs ?? []) as Row[]).map((q) => {
    const correct = new Set(q.quiz_keys?.correct_option_ids ?? []);
    return {
      id: q.id,
      kind: q.kind,
      prompt: q.prompt,
      explanation: q.quiz_keys?.explanation ?? "",
      points: q.points,
      options: [...q.quiz_options].sort((a, b) => a.position - b.position).map((o) => ({ id: o.id, label: o.label, correct: correct.has(o.id) })),
      accepted: q.quiz_keys?.accepted_answers ?? [],
    };
  });
  const isTest = lesson.kind === "test";

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <nav aria-label="Breadcrumb" className="text-small text-muted">
          <Link href="/admin/courses" className="hover:text-ink">Courses</Link> /{" "}
          <Link href={`/admin/courses/${course.id}`} className="hover:text-ink">{course.title}</Link>
          {lesson.modules ? <> / {lesson.modules.title}</> : null}
        </nav>
        <div className="flex flex-col gap-1">
          <span className="label-mono text-accent-text">{isTest ? "Graded test" : "Practice quiz"}</span>
          <h1 className="text-[24px] leading-8 font-semibold tracking-[-0.01em] break-words sm:text-[28px] sm:leading-9">{lesson.title}</h1>
        </div>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px] 2xl:grid-cols-[minmax(0,1fr)_380px] 2xl:gap-12">
        <div className="flex min-w-0 flex-col gap-8">
          <Card className="p-4 sm:p-5">
            <AssessmentSettings
              courseId={course.id}
              lesson={{
                id: lesson.id,
                title: lesson.title,
                description: lesson.description,
                pass_percent: lesson.pass_percent,
                duration: lesson.duration_seconds != null ? formatDuration(lesson.duration_seconds) : "",
              }}
            />
          </Card>
          <QuestionList courseId={course.id} lessonId={lesson.id} questions={questions} />
        </div>
        <aside className="flex flex-col gap-3 lg:sticky lg:top-8">
          <Card className="flex flex-col gap-3 p-4 text-small">
            <span className="font-medium">How {isTest ? "this test" : "this quiz"} works</span>
            {isTest ? (
              <ul className="flex list-disc flex-col gap-1.5 pl-4 text-muted">
                <li>Opens once the learner has watched every video before it in the course.</li>
                <li>2 attempts per day (resets at midnight, India time).</li>
                <li>Pass mark {lesson.pass_percent}%. Learners see their score, not the correct answers.</li>
                <li>Must be passed to complete the course.</li>
              </ul>
            ) : (
              <ul className="flex list-disc flex-col gap-1.5 pl-4 text-muted">
                <li>Always open, unlimited attempts.</li>
                <li>Pass mark {lesson.pass_percent}%. After each attempt learners see which answers were right, plus your explanations.</li>
                <li>Must be passed to complete the course.</li>
              </ul>
            )}
            <span className="border-t border-line pt-3 text-muted">
              Typed answers are marked correct when they match an accepted answer, ignoring capitals and extra spaces.
            </span>
          </Card>
          <Link href={`/admin/courses/${course.id}`} className="text-small text-muted hover:text-ink">← Back to course content</Link>
        </aside>
      </div>
    </div>
  );
}
