import type { Curriculum } from "@/lib/curriculum";
import { extrasFor, type CourseExtras } from "@/lib/course-extras";
import { formatPrice } from "@/lib/money";
import { formatTotalDuration } from "@/lib/youtube";
import type { Course, Lesson } from "@/lib/types";

/** Share of a video that must be played for it to count (mirrors WATCH_THRESHOLD in tracked-player.tsx). */
const WATCH_PERCENT = 95;
/** Graded-test attempts per India calendar day (submit_quiz in 0002_modules_quizzes.sql). */
const TEST_ATTEMPTS_PER_DAY = 2;

export interface CourseFacts {
  modules: number;
  items: number;
  videos: number;
  quizzes: number;
  tests: number;
  /** Distinct pass marks of quizzes and tests (videos have none). */
  passMarks: number[];
  /** Total video length, only when every video has a stored duration. */
  totalSeconds: number | null;
  previews: number;
  /** One line per module, or per item when the course has a single module. */
  learn: Array<{ title: string; detail: string }>;
  teaches: string[];
  extras: CourseExtras | null;
  language: string;
  price: string;
}

/** First paragraph of a description, without a leading "Goal:" label. */
function lead(text: string): string {
  const first = text.split(/\n\s*\n/)[0]?.trim() ?? "";
  return first.replace(/^goal:\s*/i, "").replace(/\s+/g, " ");
}

function upperFirst(s: string) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

export function courseFacts(course: Course, curriculum: Curriculum): CourseFacts {
  const lessons = curriculum.ordered;
  const count = (k: Lesson["kind"]) => lessons.filter((l) => l.kind === k).length;
  const videos = lessons.filter((l) => l.kind === "video");
  const graded = lessons.filter((l) => l.kind !== "video");
  const allTimed = videos.length > 0 && videos.every((l) => l.duration_seconds != null && l.duration_seconds > 0);

  const useModules = curriculum.modules.length > 1;
  const learn = useModules
    ? curriculum.modules.map((m) => ({ title: m.module.title, detail: upperFirst(lead(m.module.description)) }))
    : lessons.filter((l) => l.kind === "video").map((l) => ({ title: l.title, detail: upperFirst(lead(l.description)) }));

  const extras = extrasFor(course.slug);
  return {
    modules: curriculum.modules.length,
    items: lessons.length,
    videos: videos.length,
    quizzes: count("quiz"),
    tests: count("test"),
    passMarks: [...new Set(graded.map((l) => l.pass_percent))].sort((a, b) => a - b),
    totalSeconds: allTimed ? videos.reduce((s, l) => s + (l.duration_seconds ?? 0), 0) : null,
    previews: videos.filter((l) => l.is_preview).length,
    learn,
    teaches: learn.map((l) => l.title),
    extras,
    language: extras?.language ?? "English",
    price: formatPrice(course.price),
  };
}

export function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

/** "1 module · 7 videos · 2 practice quizzes" */
export function structureLabel(f: CourseFacts): string {
  return [
    plural(f.modules, "module", "modules"),
    f.videos ? plural(f.videos, "video", "videos") : null,
    f.quizzes ? plural(f.quizzes, "practice quiz", "practice quizzes") : null,
    f.tests ? plural(f.tests, "graded test", "graded tests") : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function passMarkLabel(f: CourseFacts): string | null {
  if (!f.passMarks.length) return null;
  return f.passMarks.length === 1 ? `${f.passMarks[0]}%` : `${f.passMarks[0]}% to ${f.passMarks[f.passMarks.length - 1]}%, depending on the quiz or test`;
}

export function durationLabel(f: CourseFacts): string | null {
  return f.totalSeconds ? `${formatTotalDuration(f.totalSeconds)} of video` : null;
}

/** How an item and the course get completed, matching the rules the app and database enforce. */
export function completionRules(f: CourseFacts): string[] {
  const rules: string[] = [];
  if (f.videos)
    rules.push(
      `A video counts as watched once you have played at least ${WATCH_PERCENT}% of it. Skipped parts don't count. For a playlist, that applies to every video in it.`,
    );
  if (f.quizzes)
    rules.push(
      "A practice quiz is complete when you reach its pass mark. You can retry it as often as you like and you see the right answers after each attempt.",
    );
  if (f.tests)
    rules.push(
      `A graded test opens once every video before it is watched. You get ${TEST_ATTEMPTS_PER_DAY} attempts per day (India time), it is complete when you reach its pass mark, and the answers are not shown.`,
    );
  rules.push(`The course is complete when all ${plural(f.items, "item", "items")} are done. Your progress is saved to your account.`);
  return rules;
}

export const COMPLETION = { WATCH_PERCENT, TEST_ATTEMPTS_PER_DAY };
