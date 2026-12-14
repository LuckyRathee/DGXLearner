"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import type { QuizResult, WatchState } from "@/lib/types";

/** Share of a video that must actually be played for it to count as watched (the player uses the same value). */
const WATCH_THRESHOLD = 0.95;

export async function enrollFree(courseId: string, slug: string) {
  const profile = await requireUser(`/courses/${slug}`);
  const supabase = await createClient();
  const { error } = await supabase
    .from("enrollments")
    .insert({ user_id: profile.id, course_id: courseId, source: "free_course" });
  // 23505 = already enrolled; that's fine.
  if (error && error.code !== "23505") throw new Error("Couldn't enroll you in this course. Try again.");
  revalidatePath(`/courses/${slug}`);
  redirect(`/courses/${slug}?welcome=1`);
}

/** Called when a lesson page opens: powers "Continue where you left off". */
export async function recordView(courseId: string, lessonId: string) {
  const profile = await requireUser();
  const supabase = await createClient();
  await supabase.from("lesson_progress").upsert(
    { user_id: profile.id, lesson_id: lessonId, course_id: courseId, last_viewed_at: new Date().toISOString() },
    { onConflict: "user_id,lesson_id", ignoreDuplicates: false },
  );
}

const MAX_RANGES = 400;

/** Cleans watched ranges sent by the player: numbers only, sorted, merged, bounded. */
function cleanWatch(input: WatchState): WatchState {
  const out: WatchState = {};
  for (const [vid, v] of Object.entries(input ?? {}).slice(0, 300)) {
    if (!/^[A-Za-z0-9_-]{11}$/.test(vid) || !v || !Array.isArray(v.ranges)) continue;
    const duration = Number(v.duration);
    if (!Number.isFinite(duration) || duration <= 0 || duration > 60 * 60 * 24) continue;
    const ranges = v.ranges
      .map(([a, b]) => [Math.max(0, Number(a)), Math.min(duration, Number(b))] as [number, number])
      .filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b) && b > a)
      .sort((x, y) => x[0] - y[0]);
    const merged: Array<[number, number]> = [];
    for (const r of ranges) {
      const last = merged[merged.length - 1];
      if (last && r[0] <= last[1] + 1) last[1] = Math.max(last[1], r[1]);
      else merged.push([Math.round(r[0] * 10) / 10, Math.round(r[1] * 10) / 10]);
    }
    out[vid] = { duration: Math.round(duration), ranges: merged.slice(0, MAX_RANGES) };
  }
  return out;
}

/**
 * Saves how much of a video the learner has actually played. The player calls this as they watch;
 * `complete` is set once every video in the item (one video, or each video of a playlist) is watched.
 */
export async function saveWatch(courseId: string, lessonId: string, slug: string, watched: WatchState, complete: boolean) {
  const profile = await requireUser();
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("lesson_progress")
    .select("completed_at")
    .eq("user_id", profile.id)
    .eq("lesson_id", lessonId)
    .maybeSingle();
  const clean = cleanWatch(watched);
  // For a single video the server checks the watched share itself; a playlist's length is only
  // known to the player, so there the player's word is taken.
  const { data: media } = await supabase.from("lesson_media").select("video_id").eq("lesson_id", lessonId).maybeSingle();
  if (media && !media.video_id.startsWith("list:")) {
    const v = clean[media.video_id];
    const share = v ? v.ranges.reduce((sum, [x, y]) => sum + (y - x), 0) / v.duration : 0;
    complete = share >= WATCH_THRESHOLD;
  }
  const now = new Date().toISOString();
  const { error } = await supabase.from("lesson_progress").upsert(
    {
      user_id: profile.id,
      lesson_id: lessonId,
      course_id: courseId,
      watched: clean,
      last_viewed_at: now,
      completed_at: existing?.completed_at ?? (complete ? now : null),
    },
    { onConflict: "user_id,lesson_id" },
  );
  if (error) return { error: "Couldn't save your progress." };
  if (complete && !existing?.completed_at) {
    revalidatePath(`/courses/${slug}`, "layout");
    revalidatePath("/home");
  }
  return { ok: true };
}

const quizErrors: Record<string, string> = {
  locked: "This test opens once you've watched every video before it.",
  attempt_limit: "You've used both attempts for today. Try again tomorrow.",
  no_access: "You need to own this course to take this.",
  no_questions: "This has no questions yet.",
  not_signed_in: "Sign in again to submit.",
  not_a_quiz: "This isn't a quiz.",
};

/** Grades a quiz or test in the database (submit_quiz), which also enforces the lock and the daily limit. */
export async function submitQuiz(
  lessonId: string,
  slug: string,
  answers: Record<string, string[] | string>,
): Promise<{ result: QuizResult } | { error: string }> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_quiz", { p_lesson: lessonId, p_answers: answers });
  if (error) {
    const key = Object.keys(quizErrors).find((k) => error.message.includes(k));
    return { error: key ? quizErrors[key] : "Couldn't submit. Check your connection and try again." };
  }
  revalidatePath(`/courses/${slug}`, "layout");
  revalidatePath("/home");
  return { result: data as QuizResult };
}
