"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, Lock, X } from "lucide-react";
import { Button, cx } from "@/components/ui";
import type { QuestionKind, QuizResult } from "@/lib/types";
import { submitQuiz } from "../../actions";

export interface RunnerQuestion {
  id: string;
  kind: QuestionKind;
  prompt: string;
  points: number;
  options: Array<{ id: string; label: string }>;
}

type Answers = Record<string, string[] | string>;

const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export function QuizRunner({
  lessonId,
  slug,
  kind,
  passPercent,
  questions,
  history,
  lockedBy,
  attemptsLeftToday,
  passed,
}: {
  lessonId: string;
  slug: string;
  kind: "quiz" | "test";
  passPercent: number;
  questions: RunnerQuestion[];
  history: Array<{ id: string; percent: number; passed: boolean; created_at: string }>;
  lockedBy: Array<{ id: string; title: string }>;
  attemptsLeftToday: number | null;
  passed: boolean;
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Answers>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [left, setLeft] = useState(attemptsLeftToday);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const isTest = kind === "test";
  const best = history.reduce((m, a) => Math.max(m, a.percent), -1);
  const totalPoints = questions.reduce((s, q) => s + q.points, 0);

  const answered = (q: RunnerQuestion) => {
    const a = answers[q.id];
    return Array.isArray(a) ? a.length > 0 : typeof a === "string" && a.trim() !== "";
  };
  const unanswered = questions.filter((q) => !answered(q)).length;

  function pick(q: RunnerQuestion, optionId: string, on: boolean) {
    setAnswers((cur) => {
      const prev = Array.isArray(cur[q.id]) ? (cur[q.id] as string[]) : [];
      const next = q.kind === "single" ? [optionId] : on ? [...new Set([...prev, optionId])] : prev.filter((x) => x !== optionId);
      return { ...cur, [q.id]: next };
    });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (unanswered && !window.confirm(`${unanswered} ${unanswered === 1 ? "question is" : "questions are"} unanswered. Submit anyway?`)) return;
    start(async () => {
      const res = await submitQuiz(lessonId, slug, answers);
      if ("error" in res) {
        setError(res.error);
        return;
      }
      setResult(res.result);
      if (res.result.attempts_left_today != null) setLeft(res.result.attempts_left_today);
      window.scrollTo({ top: 0, behavior: "smooth" });
      router.refresh();
    });
  }

  function retry() {
    setAnswers({});
    setResult(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const summary = (
    <div className="flex flex-wrap gap-x-5 gap-y-1 text-small text-muted">
      <span>{questions.length} {questions.length === 1 ? "question" : "questions"} · {totalPoints} points</span>
      <span>Pass mark {passPercent}%</span>
      {isTest ? <span>2 attempts a day{left != null ? ` · ${left} left today` : ""}</span> : <span>Unlimited attempts</span>}
      {best >= 0 ? <span>Best score {best}%</span> : null}
      {history[0] ? <span>Last attempt {date.format(new Date(history[0].created_at))}</span> : null}
      {passed ? <span className="font-medium text-success">Passed</span> : null}
    </div>
  );

  if (lockedBy.length)
    return (
      <div className="flex flex-col gap-4">
        {summary}
        <div className="flex flex-col gap-3 rounded-[8px] border border-line bg-surface p-4 sm:p-5">
          <span className="flex items-center gap-2 font-medium">
            <Lock className="size-4 text-muted" strokeWidth={1.75} aria-hidden="true" />
            Watch {lockedBy.length === 1 ? "1 more video" : `${lockedBy.length} more videos`} to unlock this test
          </span>
          <ul className="flex flex-col gap-1 text-small">
            {lockedBy.slice(0, 8).map((l) => (
              <li key={l.id}>
                <Link href={`/courses/${slug}/${l.id}`} className="text-ink-2 underline decoration-line underline-offset-2 hover:text-accent-text">{l.title}</Link>
              </li>
            ))}
            {lockedBy.length > 8 ? <li className="text-muted">and {lockedBy.length - 8} more</li> : null}
          </ul>
        </div>
      </div>
    );

  if (!questions.length) return <p className="text-muted">Questions for this {isTest ? "test" : "quiz"} are coming soon.</p>;

  if (result) {
    const byId = new Map(result.results.map((r) => [r.question_id, r]));
    const canRetry = !isTest || (left ?? 0) > 0;
    return (
      <div className="flex flex-col gap-6">
        <div
          role="status"
          className={cx(
            "flex flex-col gap-2 rounded-[8px] border p-4 sm:p-5",
            result.passed ? "border-[#cfe3d7] bg-success-soft" : "border-line bg-surface",
          )}
        >
          <span className={cx("label-mono", result.passed ? "text-success" : "text-muted")}>{result.passed ? "Passed" : "Not passed yet"}</span>
          <span className="num font-mono text-[32px] leading-10 font-medium">
            {result.percent}% <span className="text-[16px] text-muted">· {result.score} / {result.max_score} points</span>
          </span>
          <span className="text-small text-muted">
            {result.passed
              ? `You needed ${result.pass_percent}%. Nice work.`
              : `You need ${result.pass_percent}% to pass.${isTest ? (canRetry ? " You have 1 more attempt today." : " You've used today's attempts. Try again tomorrow.") : " Review the answers below and try again."}`}
          </span>
          <div className="mt-1 flex flex-wrap gap-2">
            {canRetry && !result.passed ? <Button type="button" size="sm" onClick={retry}>Try again</Button> : null}
            {canRetry && result.passed && !isTest ? <Button type="button" size="sm" variant="secondary" onClick={retry}>Take it again</Button> : null}
          </div>
        </div>

        {!isTest ? (
          <ol className="flex flex-col gap-4">
            {questions.map((q, i) => {
              const r = byId.get(q.id);
              const given = answers[q.id];
              const correctIds = new Set(r?.correct_option_ids ?? []);
              return (
                <li key={q.id} className="flex flex-col gap-3 rounded-[8px] border border-line bg-surface p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <span className={cx("mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full", r?.correct ? "bg-success text-white" : "bg-danger text-white")}>
                      {r?.correct ? <Check className="size-3.5" strokeWidth={2.5} aria-label="Correct" /> : <X className="size-3.5" strokeWidth={2.5} aria-label="Incorrect" />}
                    </span>
                    <span className="whitespace-pre-line font-medium"><span className="num text-muted">{i + 1}. </span>{q.prompt}</span>
                  </div>
                  {q.kind === "text" ? (
                    <div className="flex flex-col gap-1 pl-9 text-small">
                      <span>Your answer: <span className="font-mono">{typeof given === "string" && given.trim() ? given : "—"}</span></span>
                      {!r?.correct && r?.accepted_answers?.length ? <span className="text-success">Accepted: {r.accepted_answers.join(" · ")}</span> : null}
                    </div>
                  ) : (
                    <ul className="flex flex-col gap-1.5 pl-9 text-small">
                      {q.options.map((o) => {
                        const chosen = Array.isArray(given) && given.includes(o.id);
                        const right = correctIds.has(o.id);
                        return (
                          <li key={o.id} className={cx("flex items-center gap-2 rounded-[6px] border px-3 py-2", right ? "border-[#cfe3d7] bg-success-soft" : chosen ? "border-danger/30 bg-danger-soft" : "border-line")}>
                            <span className="flex-1">{o.label}</span>
                            {chosen ? <span className="label-mono text-[10.5px] text-muted">Your pick</span> : null}
                            {right ? <span className="label-mono text-[10.5px] text-success">Correct</span> : null}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  {r?.explanation ? <p className="pl-9 text-small text-muted">{r.explanation}</p> : null}
                </li>
              );
            })}
          </ol>
        ) : null}
      </div>
    );
  }

  if (isTest && left === 0)
    return (
      <div className="flex flex-col gap-4">
        {summary}
        <p className="rounded-[8px] border border-line bg-surface p-4 sm:p-5">
          {passed ? "You've passed this test." : "You've used both attempts for today. Come back tomorrow for two more."}
        </p>
      </div>
    );

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      {summary}
      {passed && isTest ? <p className="text-small text-muted">You&apos;ve already passed. Another attempt won&apos;t lower your result.</p> : null}
      <ol className="flex flex-col gap-4">
        {questions.map((q, i) => (
          <li key={q.id} className="rounded-[8px] border border-line bg-surface p-4 sm:p-5">
            <fieldset className="flex flex-col gap-3">
              <legend className="flex w-full items-start justify-between gap-3">
                <span className="whitespace-pre-line font-medium"><span className="num text-muted">{i + 1}. </span>{q.prompt}</span>
                <span className="label-mono num shrink-0 text-[11px] text-muted">{q.points} {q.points === 1 ? "pt" : "pts"}</span>
              </legend>
              {q.kind === "text" ? (
                <input
                  type="text"
                  value={typeof answers[q.id] === "string" ? (answers[q.id] as string) : ""}
                  onChange={(e) => setAnswers((cur) => ({ ...cur, [q.id]: e.target.value }))}
                  aria-label={`Answer to question ${i + 1}`}
                  placeholder="Type your answer"
                  maxLength={200}
                  className="h-11 rounded-[6px] border border-line bg-paper px-3 text-[16px] outline-none focus:border-ink sm:text-[15px]"
                />
              ) : (
                <div className="flex flex-col gap-1.5">
                  {q.kind === "multiple" ? <span className="text-small text-muted">Select all that apply</span> : null}
                  {q.options.map((o) => {
                    const chosen = Array.isArray(answers[q.id]) && (answers[q.id] as string[]).includes(o.id);
                    return (
                      <label
                        key={o.id}
                        className={cx(
                          "flex min-h-11 cursor-pointer items-center gap-3 rounded-[6px] border px-3 py-2 text-[15px] sm:text-[14px]",
                          chosen ? "border-ink bg-sunken" : "border-line hover:bg-sunken/60",
                        )}
                      >
                        <input
                          type={q.kind === "single" ? "radio" : "checkbox"}
                          name={q.id}
                          checked={chosen}
                          onChange={(e) => pick(q, o.id, e.target.checked)}
                          className="size-4 shrink-0 accent-[#d9480f]"
                        />
                        <span>{o.label}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </fieldset>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>{pending ? "Submitting…" : isTest ? "Submit test" : "Submit answers"}</Button>
        <span className="num text-small text-muted">{questions.length - unanswered} of {questions.length} answered</span>
        {error ? <p role="alert" className="w-full text-small text-danger">{error}</p> : null}
      </div>
    </form>
  );
}
