"use client";

import Link from "next/link";
import { useEffect, useOptimistic, useState, useTransition } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { buttonClass, cx } from "@/components/ui";
import { recordView, setLessonComplete } from "../../actions";

export function RecordView({ courseId, lessonId, enabled }: { courseId: string; lessonId: string; enabled: boolean }) {
  useEffect(() => {
    if (enabled) void recordView(courseId, lessonId);
  }, [courseId, lessonId, enabled]);
  return null;
}

/** Icon-only on phones, labelled from 640px up. */
function StepLink({ href, dir }: { href: string; dir: "prev" | "next" }) {
  const Icon = dir === "prev" ? ChevronLeft : ChevronRight;
  const label = dir === "prev" ? "Previous" : "Next";
  return (
    <Link
      href={href}
      aria-label={`${label} lesson`}
      className={cx(
        buttonClass("secondary", "sm"),
        "max-sm:size-11 max-sm:px-0",
        dir === "prev" ? "max-sm:order-1 sm:order-3" : "max-sm:order-3 sm:order-4",
      )}
    >
      {dir === "prev" ? <Icon className="size-5 sm:size-4" strokeWidth={1.75} aria-hidden="true" /> : null}
      <span className="max-sm:hidden">{label}</span>
      {dir === "next" ? <Icon className="size-5 sm:size-4" strokeWidth={1.75} aria-hidden="true" /> : null}
    </Link>
  );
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

  let main: React.ReactNode;
  if (!canTrack) {
    main = (
      <Link href={`/courses/${slug}`} className={cx(buttonClass("primary"), "max-sm:flex-1")}>
        Buy course<span className="max-md:hidden"> to unlock all lessons</span>
      </Link>
    );
  } else if (done) {
    main = (
      <div className="flex items-center gap-1 max-sm:flex-1">
        <span className="inline-flex h-11 items-center gap-2 rounded-[6px] border border-[#cfe3d7] bg-success-soft px-3 font-medium text-success sm:px-4">
          <Check className="size-4" strokeWidth={2} aria-hidden="true" />
          Completed
        </span>
        <button type="button" onClick={() => toggle(false)} disabled={pending} className="h-11 px-3 text-small text-muted underline hover:text-ink">
          Undo
        </button>
      </div>
    );
  } else {
    main = (
      <button type="button" onClick={() => toggle(true)} disabled={pending} className={cx(buttonClass("primary"), "max-sm:flex-1")}>
        <Check className="size-4" strokeWidth={2} aria-hidden="true" /> Mark as complete
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:border-t sm:border-line sm:pt-4">
      {/* Phones: a bar fixed to the bottom of the screen, thumb-reachable. From 640px: an inline row. */}
      <div
        className={cx(
          "pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 backdrop-blur-md",
          "sm:static sm:z-auto sm:border-0 sm:bg-transparent sm:pb-0 sm:backdrop-blur-none",
        )}
      >
        <div className="flex items-center gap-2 px-4 py-3 sm:flex-wrap sm:gap-3 sm:p-0">
          {prevHref ? <StepLink href={prevHref} dir="prev" /> : null}
          <div className="flex min-w-0 items-center gap-3 max-sm:order-2 max-sm:flex-1 sm:order-1">
            {main}
            {canTrack && !done ? <span className="text-small text-muted max-md:hidden">Finished watching? Mark it to update your progress.</span> : null}
          </div>
          {canTrack && done && nextHref ? (
            <Link href={nextHref} className={cx(buttonClass("primary"), "max-sm:hidden sm:order-2")}>
              Next lesson →
            </Link>
          ) : null}
          <span className="hidden flex-1 sm:order-2 sm:block" />
          {nextHref ? <StepLink href={nextHref} dir="next" /> : null}
        </div>
      </div>
      {!canTrack ? (
        <p className="text-small text-muted">This is a free preview. Buy the course to track progress and unlock every lesson.</p>
      ) : null}
      {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
    </div>
  );
}
