"use client";

import { useActionState, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";
import { Button, Field, FormMessage, Input, Textarea, cx } from "@/components/ui";
import type { ActionState, QuestionKind } from "@/lib/types";
import { updateAssessment } from "../../../actions";
import { deleteQuestion, moveQuestion, saveQuestion } from "../../../quiz-actions";

export interface EditableQuestion {
  id?: string;
  kind: QuestionKind;
  prompt: string;
  explanation: string;
  points: number;
  options: Array<{ id?: string; label: string; correct: boolean }>;
  accepted: string[];
}

const kinds: Array<{ value: QuestionKind; label: string; hint: string }> = [
  { value: "single", label: "Single choice", hint: "One correct answer" },
  { value: "multiple", label: "Multiple choice", hint: "Tick all that apply" },
  { value: "text", label: "Typed answer", hint: "Learner types the answer" },
];

export function AssessmentSettings({
  courseId,
  lesson,
}: {
  courseId: string;
  lesson: { id: string; title: string; description: string; pass_percent: number; duration: string };
}) {
  const [state, action, pending] = useActionState(updateAssessment.bind(null, lesson.id, courseId), null as ActionState);
  const fe = state?.ok ? {} : state?.fieldErrors ?? {};
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_140px_140px]">
        <Field label="Title" htmlFor="a-title" error={fe.title}>
          <Input id="a-title" name="title" defaultValue={lesson.title} maxLength={140} required />
        </Field>
        <Field label="Pass mark" htmlFor="a-pass" hint="%" error={fe.pass_percent}>
          <Input id="a-pass" name="pass_percent" type="number" min={1} max={100} defaultValue={lesson.pass_percent} className="font-mono" required />
        </Field>
        <Field label="Time to allow" htmlFor="a-duration" hint="mm:ss" error={fe.duration}>
          <Input id="a-duration" name="duration" defaultValue={lesson.duration} placeholder="15:00" className="font-mono" />
        </Field>
      </div>
      <Field label="Instructions" htmlFor="a-description" hint="shown before learners start">
        <Textarea id="a-description" name="description" rows={3} defaultValue={lesson.description} />
      </Field>
      <div className="flex flex-wrap items-center justify-end gap-3">
        <FormMessage state={state} />
        <Button type="submit" size="sm" disabled={pending}>{pending ? "Saving…" : "Save settings"}</Button>
      </div>
    </form>
  );
}

function QuestionForm({
  courseId,
  lessonId,
  initial,
  number,
  onSaved,
  onCancel,
}: {
  courseId: string;
  lessonId: string;
  initial: EditableQuestion;
  number: number;
  onSaved: () => void;
  onCancel?: () => void;
}) {
  const [q, setQ] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [fe, setFe] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const p = initial.id ?? "new";
  const choice = q.kind !== "text";

  const update = (patch: Partial<EditableQuestion>) => {
    setQ((cur) => ({ ...cur, ...patch }));
    setSaved(false);
  };
  const setOption = (i: number, patch: Partial<EditableQuestion["options"][number]>) =>
    update({
      options: q.options.map((o, j) =>
        j === i ? { ...o, ...patch } : patch.correct && q.kind === "single" ? { ...o, correct: false } : o,
      ),
    });

  function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await saveQuestion(lessonId, courseId, q);
      if (!res.ok) {
        setError(res.error);
        setFe(res.fieldErrors ?? {});
        return;
      }
      setFe({});
      setSaved(true);
      if (!q.id) setQ((cur) => ({ ...cur, id: res.id }));
      onSaved();
    });
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-4">
      <div role="radiogroup" aria-label={`Question ${number} type`} className="flex flex-wrap gap-1.5">
        {kinds.map((k) => (
          <button
            key={k.value}
            type="button"
            role="radio"
            aria-checked={q.kind === k.value}
            onClick={() =>
              update({
                kind: k.value,
                options:
                  k.value === "single" && q.options.filter((o) => o.correct).length > 1
                    ? q.options.map((o, i) => ({ ...o, correct: i === q.options.findIndex((x) => x.correct) }))
                    : q.options,
              })
            }
            className={cx(
              "flex min-h-10 flex-col items-start rounded-[6px] border px-3 py-1.5 text-left",
              q.kind === k.value ? "border-ink bg-ink text-paper" : "border-line bg-surface hover:border-ink/30",
            )}
          >
            <span className="text-small font-medium">{k.label}</span>
            <span className={cx("text-[11px]", q.kind === k.value ? "text-paper/70" : "text-muted")}>{k.hint}</span>
          </button>
        ))}
      </div>

      <Field label="Question" htmlFor={`${p}-prompt`} error={fe.prompt}>
        <Textarea id={`${p}-prompt`} rows={2} value={q.prompt} onChange={(e) => update({ prompt: e.target.value })} required />
      </Field>

      {choice ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-small font-medium">
            Answer choices <span className="font-normal text-muted">· {q.kind === "single" ? "select the correct one" : "tick every correct one"}</span>
          </legend>
          {q.options.map((o, i) => (
            <div key={o.id ?? `n${i}`} className="flex items-center gap-2">
              <label className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-[6px] hover:bg-sunken">
                <input
                  type={q.kind === "single" ? "radio" : "checkbox"}
                  name={`${p}-correct`}
                  checked={o.correct}
                  onChange={(e) => setOption(i, { correct: e.target.checked })}
                  aria-label={`Choice ${i + 1} is correct`}
                  className="size-4 accent-[#2f7d4f]"
                />
              </label>
              <Input
                value={o.label}
                onChange={(e) => setOption(i, { label: e.target.value })}
                placeholder={`Choice ${i + 1}`}
                maxLength={500}
                aria-label={`Choice ${i + 1}`}
                className={cx(o.correct && "border-success")}
              />
              <button
                type="button"
                aria-label={`Remove choice ${i + 1}`}
                onClick={() => update({ options: q.options.filter((_, j) => j !== i) })}
                className="flex size-10 shrink-0 items-center justify-center rounded-[6px] text-faint hover:bg-sunken hover:text-ink"
              >
                <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          ))}
          {fe.options ? <p className="text-small text-danger">{fe.options}</p> : null}
          {q.options.length < 12 ? (
            <div>
              <Button type="button" variant="ghost" size="sm" onClick={() => update({ options: [...q.options, { label: "", correct: false }] })}>
                <Plus className="size-4" strokeWidth={1.75} aria-hidden="true" />Add choice
              </Button>
            </div>
          ) : null}
        </fieldset>
      ) : (
        <Field
          label="Accepted answers"
          htmlFor={`${p}-accepted`}
          hint="one per line · capitals and extra spaces are ignored"
          error={fe.accepted}
        >
          <Textarea
            id={`${p}-accepted`}
            rows={3}
            value={q.accepted.join("\n")}
            onChange={(e) => update({ accepted: e.target.value.split("\n") })}
            placeholder={"self-attention\nself attention"}
            className="font-mono text-[14px]"
          />
        </Field>
      )}

      <div className="grid gap-4 sm:grid-cols-[120px_minmax(0,1fr)]">
        <Field label="Points" htmlFor={`${p}-points`} error={fe.points}>
          <Input
            id={`${p}-points`}
            type="number"
            min={1}
            max={100}
            value={q.points}
            onChange={(e) => update({ points: Math.max(1, Number(e.target.value) || 1) })}
            className="font-mono"
          />
        </Field>
        <Field label="Explanation" htmlFor={`${p}-explanation`} hint="optional · shown after practice quizzes, never after graded tests">
          <Input id={`${p}-explanation`} value={q.explanation} onChange={(e) => update({ explanation: e.target.value })} maxLength={2000} />
        </Field>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3">
        {error ? <p role="alert" className="mr-auto text-small text-danger">{error}</p> : null}
        {saved && !error ? <span className="mr-auto text-small text-success">Saved</span> : null}
        {onCancel ? <Button type="button" variant="secondary" size="sm" onClick={onCancel}>Cancel</Button> : null}
        <Button type="submit" size="sm" disabled={pending}>{pending ? "Saving…" : q.id ? "Save question" : "Add question"}</Button>
      </div>
    </form>
  );
}

const blank = (): EditableQuestion => ({
  kind: "single",
  prompt: "",
  explanation: "",
  points: 1,
  options: [
    { label: "", correct: true },
    { label: "", correct: false },
  ],
  accepted: [],
});

export function QuestionList({ courseId, lessonId, questions }: { courseId: string; lessonId: string; questions: EditableQuestion[] }) {
  const [adding, setAdding] = useState(questions.length === 0);
  const [addKey, setAddKey] = useState(0);
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState<string | null>(null);
  const total = questions.reduce((s, q) => s + q.points, 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-title font-semibold">
          Questions <span className="font-mono text-[14px] font-normal text-muted">{questions.length}</span>
        </h2>
        <span className="num text-small text-muted">{total} points in total</span>
      </div>

      <ol className="flex flex-col gap-4">
        {questions.map((q, i) => (
          <li key={q.id} className="flex flex-col gap-4 rounded-[10px] border border-line bg-surface p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="label-mono num text-muted">Question {String(i + 1).padStart(2, "0")}</span>
              <div className="flex items-center gap-1">
                <button type="button" aria-label="Move question up" disabled={i === 0 || pending} onClick={() => start(async () => { await moveQuestion(q.id!, lessonId, courseId, -1); })} className="flex size-10 items-center justify-center rounded-[6px] text-muted hover:bg-sunken disabled:opacity-30 md:size-8">
                  <ArrowUp className="size-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
                <button type="button" aria-label="Move question down" disabled={i === questions.length - 1 || pending} onClick={() => start(async () => { await moveQuestion(q.id!, lessonId, courseId, 1); })} className="flex size-10 items-center justify-center rounded-[6px] text-muted hover:bg-sunken disabled:opacity-30 md:size-8">
                  <ArrowDown className="size-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
                {confirm === q.id ? (
                  <span className="flex items-center gap-1">
                    <Button type="button" variant="danger" size="sm" className="md:h-8" disabled={pending} onClick={() => start(async () => { await deleteQuestion(q.id!, lessonId, courseId); setConfirm(null); })}>Delete</Button>
                    <Button type="button" variant="ghost" size="sm" className="md:h-8" onClick={() => setConfirm(null)}>Cancel</Button>
                  </span>
                ) : (
                  <button type="button" aria-label={`Delete question ${i + 1}`} onClick={() => setConfirm(q.id!)} className="flex size-10 items-center justify-center rounded-[6px] text-faint hover:bg-danger-soft hover:text-danger md:size-8">
                    <Trash2 className="size-4" strokeWidth={1.5} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
            <QuestionForm courseId={courseId} lessonId={lessonId} initial={q} number={i + 1} onSaved={() => {}} />
          </li>
        ))}
      </ol>

      {adding ? (
        <div className="flex flex-col gap-4 rounded-[10px] border border-dashed border-line p-4 sm:p-5">
          <span className="label-mono num text-muted">New question · {String(questions.length + 1).padStart(2, "0")}</span>
          <QuestionForm
            key={addKey}
            courseId={courseId}
            lessonId={lessonId}
            initial={blank()}
            number={questions.length + 1}
            onSaved={() => { setAdding(false); setAddKey((k) => k + 1); }}
            onCancel={questions.length ? () => setAdding(false) : undefined}
          />
        </div>
      ) : (
        <div>
          <Button type="button" size="sm" onClick={() => setAdding(true)}><Plus className="size-4" strokeWidth={1.75} aria-hidden="true" />Add question</Button>
        </div>
      )}
    </div>
  );
}
