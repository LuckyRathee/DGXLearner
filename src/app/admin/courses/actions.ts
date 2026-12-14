"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { rupeesToPaise } from "@/lib/money";
import { parseDuration, parseYouTubeId } from "@/lib/youtube";
import type { ActionState, CourseStatus } from "@/lib/types";

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const courseSchema = z.object({
  title: z.string().trim().min(1, "Give the course a title.").max(140),
  slug: z.string().trim().max(80).optional(),
  summary: z.string().trim().max(160, "Keep the summary under 160 characters.").default(""),
  description: z.string().trim().max(5000).default(""),
  thumbnail_url: z.string().trim().url("Enter a full image URL, starting with https://").or(z.literal("")).optional(),
  price: z.string().default("0"),
});

function readCourse(form: FormData) {
  const parsed = courseSchema.safeParse({
    title: form.get("title"),
    slug: form.get("slug") ?? undefined,
    summary: form.get("summary") ?? "",
    description: form.get("description") ?? "",
    thumbnail_url: form.get("thumbnail_url") ?? "",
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
  redirect("/admin/courses");
}

/* ─── Lessons ──────────────────────────────────────────────────────────── */

const lessonSchema = z.object({
  title: z.string().trim().min(1, "Give the lesson a title.").max(140),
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
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { error: "Check the highlighted fields.", fieldErrors } as const;
  }
  const videoId = parseYouTubeId(parsed.data.url);
  if (!videoId) return { error: "Check the highlighted fields.", fieldErrors: { url: "That doesn't look like a YouTube video or playlist link." } } as const;
  const duration = parsed.data.duration ? parseDuration(parsed.data.duration) : null;
  if (parsed.data.duration && duration == null) return { error: "Check the highlighted fields.", fieldErrors: { duration: "Use mm:ss, like 12:30." } } as const;
  return { lesson: { title: parsed.data.title, description: parsed.data.description, duration_seconds: duration, is_preview: parsed.data.is_preview }, videoId } as const;
}

export async function addLesson(courseId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = readLesson(form);
  if ("error" in r) return { error: r.error, fieldErrors: r.fieldErrors };
  const supabase = await createClient();
  const { data: last } = await supabase.from("lessons").select("position").eq("course_id", courseId).order("position", { ascending: false }).limit(1).maybeSingle();
  const { data: lesson, error } = await supabase
    .from("lessons")
    .insert({ ...r.lesson, course_id: courseId, position: (last?.position ?? -1) + 1 })
    .select("id")
    .single();
  if (error || !lesson) return { error: "Couldn't add the lesson. Try again." };
  const { error: mediaError } = await supabase.from("lesson_media").insert({ lesson_id: lesson.id, provider: "youtube", video_id: r.videoId });
  if (mediaError) {
    await supabase.from("lessons").delete().eq("id", lesson.id);
    return { error: "Couldn't save the video link. Try again." };
  }
  revalidatePath(`/admin/courses/${courseId}`);
  return { ok: true, message: "Lesson added" };
}

export async function updateLesson(lessonId: string, courseId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = readLesson(form);
  if ("error" in r) return { error: r.error, fieldErrors: r.fieldErrors };
  const supabase = await createClient();
  const { error } = await supabase.from("lessons").update(r.lesson).eq("id", lessonId);
  if (error) return { error: "Couldn't save the lesson. Try again." };
  await supabase.from("lesson_media").upsert({ lesson_id: lessonId, provider: "youtube", video_id: r.videoId });
  revalidatePath(`/admin/courses/${courseId}`);
  return { ok: true, message: "Lesson saved" };
}

export async function deleteLesson(lessonId: string, courseId: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("lessons").delete().eq("id", lessonId);
  revalidatePath(`/admin/courses/${courseId}`);
  return error ? { error: "Couldn't delete the lesson." } : { ok: true };
}

export async function togglePreview(lessonId: string, courseId: string, value: boolean) {
  await requireAdmin();
  const supabase = await createClient();
  await supabase.from("lessons").update({ is_preview: value }).eq("id", lessonId);
  revalidatePath(`/admin/courses/${courseId}`);
}

export async function reorderLessons(courseId: string, orderedIds: string[]) {
  await requireAdmin();
  const supabase = await createClient();
  const results = await Promise.all(
    orderedIds.map((id, position) => supabase.from("lessons").update({ position }).eq("id", id).eq("course_id", courseId)),
  );
  revalidatePath(`/admin/courses/${courseId}`);
  return results.some((r) => r.error) ? { error: "Couldn't save the new order. Refresh and try again." } : { ok: true };
}
