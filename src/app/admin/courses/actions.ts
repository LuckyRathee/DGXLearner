"use server";

import { revalidatePath, updateTag } from "next/cache";
import { PUBLIC_COURSES_TAG } from "@/lib/public-cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { rupeesToPaise } from "@/lib/money";
import { slugify } from "@/lib/slug";
import { parseDuration, parseYouTubeId } from "@/lib/youtube";
import type { ActionState, CourseStatus } from "@/lib/types";

const courseSchema = z.object({
  title: z.string().trim().min(1, "Give the course a title.").max(140),
  slug: z.string().trim().max(80).optional(),
  summary: z.string().trim().max(160, "Keep the summary under 160 characters.").default(""),
  description: z.string().trim().max(5000).default(""),
  thumbnail_url: z.string().trim().url("Enter a full image URL, starting with https://").or(z.literal("")).optional(),
  subject: z.string().trim().max(40, "Keep the subject under 40 characters.").default(""),
  price: z.string().default("0"),
});

function readCourse(form: FormData) {
  const parsed = courseSchema.safeParse({
    title: form.get("title"),
    slug: form.get("slug") ?? undefined,
    summary: form.get("summary") ?? "",
    description: form.get("description") ?? "",
    thumbnail_url: form.get("thumbnail_url") ?? "",
    subject: form.get("subject") ?? "",
    price: form.get("price") ?? "0",
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { error: "Check the highlighted fields.", fieldErrors } as const;
  }
  const price = rupeesToPaise(parsed.data.price);
  if (price == null) return { error: "Check the highlighted fields.", fieldErrors: { price: "Enter a price like 1499 or 1499.50." } } as const;
  const slug = slugify(parsed.data.slug || parsed.data.title);
  if (!slug) return { error: "Check the highlighted fields.", fieldErrors: { slug: "Use letters or numbers in the URL." } } as const;
  return {
    data: {
      title: parsed.data.title,
      slug,
      summary: parsed.data.summary,
      description: parsed.data.description,
      thumbnail_url: parsed.data.thumbnail_url || null,
      subject: parsed.data.subject,
      price,
    },
  } as const;
}

export async function createCourse(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = readCourse(form);
  if ("error" in r) return { error: r.error, fieldErrors: r.fieldErrors };
  const supabase = await createClient();
  const { data, error } = await supabase.from("courses").insert({ ...r.data, status: "draft" }).select("id").single();
  if (error) {
    if (error.code === "23505") return { error: "That URL is already used by another course.", fieldErrors: { slug: "Already taken." } };
    return { error: "Couldn't create the course. Try again." };
  }
  revalidatePath("/admin/courses");
  redirect(`/admin/courses/${data.id}`);
}

export async function updateCourse(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = readCourse(form);
  if ("error" in r) return { error: r.error, fieldErrors: r.fieldErrors };
  const supabase = await createClient();
  const { error } = await supabase.from("courses").update(r.data).eq("id", id);
  if (error) {
    if (error.code === "23505") return { error: "That URL is already used by another course.", fieldErrors: { slug: "Already taken." } };
    return { error: "Couldn't save changes. Try again." };
  }
  revalidatePath("/admin/courses");
  revalidatePath(`/admin/courses/${id}`);
  revalidatePath("/courses", "layout");
  updateTag(PUBLIC_COURSES_TAG);
  return { ok: true, message: "Changes saved" };
}

export async function setCourseStatus(id: string, status: CourseStatus) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("courses").update({ status }).eq("id", id);
  if (error) return { error: "Couldn't change the status. Try again." };
  revalidatePath("/admin/courses");
  revalidatePath(`/admin/courses/${id}`);
  revalidatePath("/courses", "layout");
  updateTag(PUBLIC_COURSES_TAG);
  return { ok: true };
}

export async function deleteCourse(id: string, confirmTitle: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { data: course } = await supabase.from("courses").select("title").eq("id", id).single();
  if (!course) return { error: "This course no longer exists." };
  if (confirmTitle.trim() !== course.title) return { error: "The title you typed doesn't match." };
  const { error } = await supabase.from("courses").delete().eq("id", id);
  if (error) {
    return { error: error.message.includes("buyers") ? "This course has buyers, so it can only be archived." : "Couldn't delete the course." };
  }
  revalidatePath("/admin/courses");
  updateTag(PUBLIC_COURSES_TAG);
  redirect("/admin/courses");
}

/* ─── Modules ──────────────────────────────────────────────────────────── */

const moduleSchema = z.object({
  title: z.string().trim().min(1, "Give the module a title.").max(140),
  description: z.string().trim().max(2000).default(""),
});

function fieldErrorsOf(issues: z.core.$ZodIssue[]) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) fieldErrors[String(issue.path[0])] ??= issue.message;
  return fieldErrors;
}

function revalidateCourse(courseId: string) {
  updateTag(PUBLIC_COURSES_TAG);
  revalidatePath(`/admin/courses/${courseId}`, "layout");
  revalidatePath("/courses", "layout");
  revalidatePath("/llms-full.txt");
}

export async function addModule(courseId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = moduleSchema.safeParse({ title: form.get("title"), description: form.get("description") ?? "" });
  if (!parsed.success) return { error: "Check the highlighted fields.", fieldErrors: fieldErrorsOf(parsed.error.issues) };
  const supabase = await createClient();
  const { data: last } = await supabase.from("modules").select("position").eq("course_id", courseId).order("position", { ascending: false }).limit(1).maybeSingle();
  const { error } = await supabase.from("modules").insert({ ...parsed.data, course_id: courseId, position: (last?.position ?? -1) + 1 });
  if (error) return { error: "Couldn't add the module. Try again." };
  revalidateCourse(courseId);
  return { ok: true, message: "Module added" };
}

export async function updateModule(moduleId: string, courseId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = moduleSchema.safeParse({ title: form.get("title"), description: form.get("description") ?? "" });
  if (!parsed.success) return { error: "Check the highlighted fields.", fieldErrors: fieldErrorsOf(parsed.error.issues) };
  const supabase = await createClient();
  const { error } = await supabase.from("modules").update(parsed.data).eq("id", moduleId);
  if (error) return { error: "Couldn't save the module. Try again." };
  revalidateCourse(courseId);
  return { ok: true, message: "Module saved" };
}

/** Deletes the module and everything in it (videos, quizzes, tests, learners' progress on them). */
export async function deleteModule(moduleId: string, courseId: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("modules").delete().eq("id", moduleId);
  revalidateCourse(courseId);
  return error ? { error: "Couldn't delete the module." } : { ok: true };
}

export async function moveModule(moduleId: string, courseId: string, dir: -1 | 1) {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("modules").select("id").eq("course_id", courseId).order("position").order("created_at");
  const ids = (data ?? []).map((m) => m.id as string);
  const i = ids.indexOf(moduleId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= ids.length) return { ok: true };
  [ids[i], ids[j]] = [ids[j], ids[i]];
  const results = await Promise.all(ids.map((id, position) => supabase.from("modules").update({ position }).eq("id", id)));
  revalidateCourse(courseId);
  return results.some((r) => r.error) ? { error: "Couldn't move the module." } : { ok: true };
}

/* ─── Videos ───────────────────────────────────────────────────────────── */

const lessonSchema = z.object({
  title: z.string().trim().min(1, "Give the video a title.").max(140),
  description: z.string().trim().max(5000).default(""),
  url: z.string().trim().min(1, "Paste a YouTube link."),
  duration: z.string().trim().default(""),
  is_preview: z.boolean(),
});

function readLesson(form: FormData) {
  const parsed = lessonSchema.safeParse({
    title: form.get("title"),
    description: form.get("description") ?? "",
    url: form.get("url"),
    duration: form.get("duration") ?? "",
    is_preview: form.get("is_preview") === "on",
  });
  if (!parsed.success) return { error: "Check the highlighted fields.", fieldErrors: fieldErrorsOf(parsed.error.issues) } as const;
  const videoId = parseYouTubeId(parsed.data.url);
  if (!videoId) return { error: "Check the highlighted fields.", fieldErrors: { url: "That doesn't look like a YouTube video or playlist link." } } as const;
  const duration = parsed.data.duration ? parseDuration(parsed.data.duration) : null;
  if (parsed.data.duration && duration == null) return { error: "Check the highlighted fields.", fieldErrors: { duration: "Use mm:ss or h:mm:ss, like 12:30." } } as const;
  return { lesson: { title: parsed.data.title, description: parsed.data.description, duration_seconds: duration, is_preview: parsed.data.is_preview }, videoId } as const;
}

async function nextPosition(supabase: Awaited<ReturnType<typeof createClient>>, moduleId: string) {
  const { data: last } = await supabase.from("lessons").select("position").eq("module_id", moduleId).order("position", { ascending: false }).limit(1).maybeSingle();
  return (last?.position ?? -1) + 1;
}

/** Adds a video to a module. With `isIntro`, it becomes the module's intro video (one per module). */
export async function addLesson(courseId: string, moduleId: string, isIntro: boolean, _prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = readLesson(form);
  if ("error" in r) return { error: r.error, fieldErrors: r.fieldErrors };
  const supabase = await createClient();
  const { data: lesson, error } = await supabase
    .from("lessons")
    .insert({ ...r.lesson, course_id: courseId, module_id: moduleId, kind: "video", is_intro: isIntro, position: isIntro ? 0 : await nextPosition(supabase, moduleId) })
    .select("id")
    .single();
  if (error || !lesson) return { error: error?.code === "23505" ? "This module already has an intro video." : "Couldn't add the video. Try again." };
  const { error: mediaError } = await supabase.from("lesson_media").insert({ lesson_id: lesson.id, provider: "youtube", video_id: r.videoId });
  if (mediaError) {
    await supabase.from("lessons").delete().eq("id", lesson.id);
    return { error: "Couldn't save the video link. Try again." };
  }
  revalidateCourse(courseId);
  return { ok: true, message: isIntro ? "Intro video added" : "Video added" };
}

export async function updateLesson(lessonId: string, courseId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = readLesson(form);
  if ("error" in r) return { error: r.error, fieldErrors: r.fieldErrors };
  const supabase = await createClient();
  const { error } = await supabase.from("lessons").update(r.lesson).eq("id", lessonId);
  if (error) return { error: "Couldn't save the video. Try again." };
  await supabase.from("lesson_media").upsert({ lesson_id: lessonId, provider: "youtube", video_id: r.videoId });
  revalidateCourse(courseId);
  return { ok: true, message: "Video saved" };
}

const lengthsSchema = z.array(z.object({ id: z.uuid(), seconds: z.number().int().min(1).max(3_600_000) })).min(1).max(500);

/** Saves video lengths the admin's browser read from YouTube. */
export async function saveVideoLengths(courseId: string, lengths: Array<{ id: string; seconds: number }>): Promise<{ error?: string }> {
  await requireAdmin();
  const parsed = lengthsSchema.safeParse(lengths);
  if (!parsed.success) return { error: "Those lengths don't look right. Try again." };
  const supabase = await createClient();
  const results = await Promise.all(
    parsed.data.map(({ id, seconds }) =>
      supabase.from("lessons").update({ duration_seconds: seconds }).eq("id", id).eq("course_id", courseId).eq("kind", "video"),
    ),
  );
  revalidateCourse(courseId);
  return results.some((r) => r.error) ? { error: "Couldn't save every length. Try again." } : {};
}

/** Deletes any item: a video, an intro video, a quiz or a test. */
export async function deleteLesson(lessonId: string, courseId: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("lessons").delete().eq("id", lessonId);
  revalidateCourse(courseId);
  return error ? { error: "Couldn't delete it." } : { ok: true };
}

export async function togglePreview(lessonId: string, courseId: string, value: boolean) {
  await requireAdmin();
  const supabase = await createClient();
  await supabase.from("lessons").update({ is_preview: value }).eq("id", lessonId);
  revalidateCourse(courseId);
}

export async function reorderLessons(courseId: string, moduleId: string, orderedIds: string[]) {
  await requireAdmin();
  const supabase = await createClient();
  const results = await Promise.all(
    orderedIds.map((id, position) => supabase.from("lessons").update({ position }).eq("id", id).eq("module_id", moduleId)),
  );
  revalidateCourse(courseId);
  return results.some((r) => r.error) ? { error: "Couldn't save the new order. Refresh and try again." } : { ok: true };
}

export async function moveLessonToModule(lessonId: string, courseId: string, moduleId: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("lessons")
    .update({ module_id: moduleId, is_intro: false, position: await nextPosition(supabase, moduleId) })
    .eq("id", lessonId)
    .eq("course_id", courseId);
  revalidateCourse(courseId);
  return error ? { error: "Couldn't move it." } : { ok: true };
}

/* ─── Practice quizzes and graded tests ────────────────────────────────── */

const assessmentSchema = z.object({
  title: z.string().trim().min(1, "Give it a title.").max(140),
  description: z.string().trim().max(5000).default(""),
  pass_percent: z.coerce.number({ message: "Enter a number from 1 to 100." }).int("Use a whole number.").min(1, "At least 1%.").max(100, "At most 100%."),
  duration: z.string().trim().default(""),
});

function readAssessment(form: FormData) {
  const parsed = assessmentSchema.safeParse({
    title: form.get("title"),
    description: form.get("description") ?? "",
    pass_percent: form.get("pass_percent") ?? "70",
    duration: form.get("duration") ?? "",
  });
  if (!parsed.success) return { error: "Check the highlighted fields.", fieldErrors: fieldErrorsOf(parsed.error.issues) } as const;
  const duration = parsed.data.duration ? parseDuration(parsed.data.duration) : null;
  if (parsed.data.duration && duration == null) return { error: "Check the highlighted fields.", fieldErrors: { duration: "Use mm:ss, like 15:00." } } as const;
  return { data: { title: parsed.data.title, description: parsed.data.description, pass_percent: parsed.data.pass_percent, duration_seconds: duration } } as const;
}

export async function addAssessment(courseId: string, moduleId: string, kind: "quiz" | "test", _prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = readAssessment(form);
  if ("error" in r) return { error: r.error, fieldErrors: r.fieldErrors };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lessons")
    .insert({ ...r.data, course_id: courseId, module_id: moduleId, kind, is_preview: false, position: await nextPosition(supabase, moduleId) })
    .select("id")
    .single();
  if (error || !data) return { error: "Couldn't add it. Try again." };
  revalidateCourse(courseId);
  redirect(`/admin/courses/${courseId}/quiz/${data.id}`);
}

export async function updateAssessment(lessonId: string, courseId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = readAssessment(form);
  if ("error" in r) return { error: r.error, fieldErrors: r.fieldErrors };
  const supabase = await createClient();
  const { error } = await supabase.from("lessons").update(r.data).eq("id", lessonId);
  if (error) return { error: "Couldn't save. Try again." };
  revalidateCourse(courseId);
  return { ok: true, message: "Saved" };
}
