"use client";

import Link from "next/link";
import { useEffect, useOptimistic, useState, useTransition } from "react";
import { Check } from "lucide-react";
import { buttonClass } from "@/components/ui";
import { recordView, setLessonComplete } from "../../actions";

export function RecordView({ courseId, lessonId, enabled }: { courseId: string; lessonId: string; enabled: boolean }) {
  useEffect(() => {
    if (enabled) void recordView(courseId, lessonId);
  }, [courseId, lessonId, enabled]);
  return null;
}

export function LessonActions({
  courseId,
  lessonId,
  slug,
  completed,
  canTrack,
  nextHref,
  prevHref,
}: {
  courseId: string;
  lessonId: string;
  slug: string;
  completed: boolean;
  canTrack: boolean;
  nextHref: string | null;
  prevHref: string | null;
}) {
  const [done, setDone] = useOptimistic(completed);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function toggle(value: boolean) {
    setError(null);
    start(async () => {
      setDone(value);
      const res = await setLessonComplete(courseId, lessonId, slug, value);
      if (res?.error) setError(res.error);
    });
  }

  return (
    <div className="flex flex-col gap-3 border-t border-line pt-4">
      <div className="flex flex-wrap items-center gap-3">
        {canTrack ? (
          done ? (
            <>
              <span className="inline-flex h-11 items-center gap-2 rounded-[6px] border border-[#cfe3d7] bg-success-soft px-4 font-medium text-success">
                <Check className="size-4" strokeWidth={2} aria-hidden="true" /> Completed
              </span>
              <button type="button" onClick={() => toggle(false)} disabled={pending} className="h-11 px-2 text-small text-muted underline hover:text-ink">
                Undo
              </button>
              {nextHref ? (
                <Link href={nextHref} className={buttonClass("primary")}>
                  Next lesson →
                </Link>
              ) : null}
            </>
          ) : (
            <>
              <button type="button" onClick={() => toggle(true)} disabled={pending} className={buttonClass("primary")}>
                <Check className="size-4" strokeWidth={2} aria-hidden="true" /> Mark as complete
              </button>
              <span className="text-small text-muted">Finished watching? Mark it to update your progress.</span>
            </>
          )
        ) : (
          <span className="text-small text-muted">This is a free preview. Buy the course to track progress and unlock every lesson.</span>
        )}
        <span className="flex-1" />
        {prevHref ? (
          <Link href={prevHref} className={buttonClass("secondary", "sm")}>
            ← Previous
          </Link>
        ) : null}
        {nextHref ? (
          <Link href={nextHref} className={buttonClass("secondary", "sm")}>
            Next →
          </Link>
        ) : null}
      </div>
      {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
    </div>
  );
}
