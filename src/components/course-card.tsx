import Link from "next/link";
import { Cover, Progress } from "@/components/ui";
import { formatPrice } from "@/lib/money";
import { formatTotalDuration } from "@/lib/youtube";
import type { CourseSummary, CourseProgress } from "@/lib/data";

export function CourseCard({
  course,
  index,
  progress,
}: {
  course: CourseSummary;
  index?: number;
  progress?: CourseProgress | null;
}) {
  const done = progress && progress.total > 0 && progress.completed >= progress.total;
  return (
    <Link href={`/courses/${course.slug}`} className="group flex flex-col gap-3.5 text-ink">
      {course.thumbnail_url ? (
        // Covers are 16:9; width and height reserve the space. Cards past the first row load when scrolled to.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={course.thumbnail_url}
          alt=""
          width={640}
          height={360}
          loading={index != null && index > 4 ? "lazy" : undefined}
          decoding="async"
          className="aspect-video h-auto w-full rounded-[6px] object-cover"
        />
      ) : (
        <Cover index={index} title={course.title} />
      )}
      <div className="flex flex-col gap-2">
        {course.subject ? <span className="text-small text-muted">{course.subject}</span> : null}
        <span className="text-heading font-medium group-hover:text-accent-text">{course.title}</span>
        {progress ? (
          <>
            <Progress value={progress.pct} tone={done ? "success" : "accent"} height={2} />
            <span className={`label-mono num ${done ? "text-success" : "text-muted"}`}>
              {done ? `✓ Completed · ${progress.total} / ${progress.total}` : `${progress.completed} / ${progress.total} done · ${progress.pct}%`}
            </span>
          </>
        ) : (
          <div className="flex items-baseline justify-between gap-3">
            <span className="label-mono num text-muted">
              {course.lessonCount} lessons{course.totalSeconds ? ` · ${formatTotalDuration(course.totalSeconds)} of video` : ""}
            </span>
            <span className="num font-mono text-[14px] font-medium">{formatPrice(course.price)}</span>
          </div>
        )}
      </div>
    </Link>
  );
}
