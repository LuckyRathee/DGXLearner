"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const questionSchema = z
  .object({
    id: z.string().uuid().optional(),
    kind: z.enum(["single", "multiple", "text"]),
    prompt: z.string().trim().min(1, "Write the question.").max(2000),
    explanation: z.string().trim().max(2000).default(""),
    points: z.number().int().min(1, "At least 1 point.").max(100),
    options: z.array(z.object({ id: z.string().uuid().optional(), label: z.string().trim().max(500), correct: z.boolean() })).max(12),
    accepted: z.array(z.string().trim().max(200)).max(20),
  })
  .transform((q) => ({
    ...q,
    options: q.kind === "text" ? [] : q.options.filter((o) => o.label),
    accepted: q.kind === "text" ? [...new Set(q.accepted.filter(Boolean))] : [],
  }))
  .superRefine((q, ctx) => {
    if (q.kind === "text") {
      if (!q.accepted.length) ctx.addIssue({ code: "custom", path: ["accepted"], message: "Add at least one accepted answer." });
      return;
    }
    if (q.options.length < 2) ctx.addIssue({ code: "custom", path: ["options"], message: "Add at least two answer choices." });
    const correct = q.options.filter((o) => o.correct).length;
    if (q.kind === "single" && correct !== 1) ctx.addIssue({ code: "custom", path: ["options"], message: "Mark exactly one correct answer." });
    if (q.kind === "multiple" && correct < 1) ctx.addIssue({ code: "custom", path: ["options"], message: "Mark at least one correct answer." });
  });

export type QuestionInput = z.input<typeof questionSchema>;
export type SaveQuestionResult = { ok: true; id: string } | { ok?: false; error: string; fieldErrors?: Record<string, string> };

function refresh(courseId: string, lessonId: string) {
  revalidatePath(`/admin/courses/${courseId}`, "layout");
  revalidatePath(`/admin/courses/${courseId}/quiz/${lessonId}`);
}

/** Creates or updates one question with its answer choices and its answer key. */
export async function saveQuestion(lessonId: string, courseId: string, input: QuestionInput): Promise<SaveQuestionResult> {
  await requireAdmin();
  const parsed = questionSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { error: "Check the highlighted fields.", fieldErrors };
  }
  const q = parsed.data;
  const supabase = await createClient();

  const { data: lesson } = await supabase.from("lessons").select("kind").eq("id", lessonId).maybeSingle();
  if (!lesson || lesson.kind === "video") return { error: "This quiz no longer exists." };

  let questionId = q.id;
  const fields = { kind: q.kind, prompt: q.prompt, points: q.points };
  if (questionId) {
    const { error } = await supabase.from("quiz_questions").update(fields).eq("id", questionId).eq("lesson_id", lessonId);
    if (error) return { error: "Couldn't save the question. Try again." };
  } else {
    const { data: last } = await supabase.from("quiz_questions").select("position").eq("lesson_id", lessonId).order("position", { ascending: false }).limit(1).maybeSingle();
    const { data, error } = await supabase
      .from("quiz_questions")
      .insert({ ...fields, lesson_id: lessonId, position: (last?.position ?? -1) + 1 })
      .select("id")
      .single();
    if (error || !data) return { error: "Couldn't add the question. Try again." };
    questionId = data.id as string;
  }

  // Answer choices: drop removed ones, update kept ones, insert new ones, in the order given.
  const keep = q.options.map((o) => o.id).filter((id): id is string => !!id);
  let del = supabase.from("quiz_options").delete().eq("question_id", questionId);
  if (keep.length) del = del.not("id", "in", `(${keep.join(",")})`);
  const { error: delError } = await del;
  if (delError) return { error: "Couldn't save the answer choices. Try again." };

  const correctIds: string[] = [];
  for (const [position, o] of q.options.entries()) {
    if (o.id) {
      const { error } = await supabase.from("quiz_options").update({ label: o.label, position }).eq("id", o.id).eq("question_id", questionId);
      if (error) return { error: "Couldn't save the answer choices. Try again." };
      if (o.correct) correctIds.push(o.id);
    } else {
      const { data, error } = await supabase.from("quiz_options").insert({ question_id: questionId, label: o.label, position }).select("id").single();
      if (error || !data) return { error: "Couldn't save the answer choices. Try again." };
      if (o.correct) correctIds.push(data.id as string);
    }
  }

  const { error: keyError } = await supabase
    .from("quiz_keys")
    .upsert({ question_id: questionId, correct_option_ids: correctIds, accepted_answers: q.accepted, explanation: q.explanation });
  if (keyError) return { error: "Couldn't save the correct answer. Try again." };

  refresh(courseId, lessonId);
  return { ok: true, id: questionId };
}

export async function deleteQuestion(questionId: string, lessonId: string, courseId: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("quiz_questions").delete().eq("id", questionId).eq("lesson_id", lessonId);
  refresh(courseId, lessonId);
  return error ? { error: "Couldn't delete the question." } : { ok: true };
}

export async function moveQuestion(questionId: string, lessonId: string, courseId: string, dir: -1 | 1) {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("quiz_questions").select("id").eq("lesson_id", lessonId).order("position").order("created_at");
  const ids = (data ?? []).map((r) => r.id as string);
  const i = ids.indexOf(questionId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= ids.length) return { ok: true };
  [ids[i], ids[j]] = [ids[j], ids[i]];
  await Promise.all(ids.map((id, position) => supabase.from("quiz_questions").update({ position }).eq("id", id)));
  refresh(courseId, lessonId);
  return { ok: true };
}
