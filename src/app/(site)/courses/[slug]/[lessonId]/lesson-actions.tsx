"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { buttonClass, cx } from "@/components/ui";
import type { LessonKind } from "@/lib/types";
import { recordView } from "../../actions";
import { useWatchStatus } from "./tracked-player";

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
  slug,
  kind,
  completed,
  canTrack,
  nextHref,
  prevHref,
}: {
  slug: string;
  kind: LessonKind;
  completed: boolean;
  canTrack: boolean;
  nextHref: string | null;
  prevHref: string | null;
}) {
  const watch = useWatchStatus();
  const done = kind === "video" ? completed || !!watch?.done : completed;
  const chip = "inline-flex h-11 items-center gap-2 rounded-[6px] px-3 font-medium sm:px-4";

  let main: React.ReactNode;
  if (!canTrack) {
    main = (
      <Link href={`/courses/${slug}`} className={cx(buttonClass("primary"), "max-sm:flex-1")}>
        Buy course<span className="max-md:hidden"> to unlock everything</span>
      </Link>
    );
  } else if (done) {
    main = (
      <span className={cx(chip, "border border-[#cfe3d7] bg-success-soft text-success")}>
        <Check className="size-4" strokeWidth={2} aria-hidden="true" />
        {kind === "video" ? "Watched" : "Passed"}
      </span>
    );
  } else if (kind === "video") {
    const playlist = (watch?.videos ?? 1) > 1;
    main = (
      <span className={cx(chip, "num whitespace-nowrap border border-line bg-surface text-ink-2")} aria-live="polite">
        {playlist ? `${watch?.videosDone ?? 0} / ${watch?.videos} videos watched` : `Watched ${watch?.pct ?? 0}%`}
      </span>
    );
  } else {
    main = <span className={cx(chip, "border border-line bg-surface text-ink-2")}>Pass to complete</span>;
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
            {canTrack && !done && kind === "video" ? (
              <span className="text-small text-muted max-md:hidden">Completes on its own once you&apos;ve watched the whole video. Skipped parts don&apos;t count.</span>
            ) : null}
          </div>
          {canTrack && done && nextHref ? (
            <Link href={nextHref} className={cx(buttonClass("primary"), "max-sm:hidden sm:order-2")}>
              Next →
            </Link>
          ) : null}
          <span className="hidden flex-1 sm:order-2 sm:block" />
          {nextHref ? <StepLink href={nextHref} dir="next" /> : null}
        </div>
      </div>
      {!canTrack ? (
        <p className="text-small text-muted">This is a free preview. Buy the course to track progress and unlock every video, quiz and test.</p>
      ) : null}
    </div>
  );
}
