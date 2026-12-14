import Link from "next/link";
import { ClipboardCheck, ListChecks, Lock, PlayCircle } from "lucide-react";
import { cx } from "@/components/ui";
import { videosLeftBefore, type Curriculum } from "@/lib/curriculum";
import { formatDuration, formatTotalDuration } from "@/lib/youtube";
import type { Lesson } from "@/lib/types";

/**
 * The course outline grouped by module. Used on the course page and in the lesson sidebar.
 * `canOpen` decides which items link through (owners: everything; others: free previews).
 */
export function CurriculumList({
  curriculum,
  slug,
  owns,
  signedIn,
  done,
  viewed,
  currentId,
  canOpen,
  variant = "page",
}: {
  curriculum: Curriculum;
  slug: string;
  owns: boolean;
  signedIn: boolean;
  done: Set<string>;
  viewed: Set<string>;
  currentId?: string;
  canOpen: (l: Lesson) => boolean;
  variant?: "page" | "sidebar";
}) {
  const page = variant === "page";
  return (
    <ol className={cx("flex flex-col", page ? "gap-4" : "gap-1")}>
      {curriculum.modules.map((node, mi) => {
        const doneHere = node.all.filter((l) => done.has(l.id)).length;
        return (
          <li key={node.module.id} className={cx(page && "overflow-hidden rounded-[8px] border border-line bg-surface")}>
            <div className={cx("flex flex-col gap-0.5", page ? "border-b border-line bg-paper/60 px-4 py-3" : "px-3 pt-4 pb-1.5")}>
              <span className="label-mono num text-[11px] text-muted">
                Module {String(mi + 1).padStart(2, "0")}
                {owns && node.all.length ? ` · ${doneHere}/${node.all.length} done` : ` · ${node.all.length} ${node.all.length === 1 ? "item" : "items"}`}
                {page && node.totalSeconds ? ` · ${formatTotalDuration(node.totalSeconds)}` : ""}
              </span>
              <span className={cx("font-semibold break-words", page ? "text-[15px]" : "text-[14px] leading-5")}>{node.module.title}</span>
              {page && node.module.description ? <span className="max-w-[72ch] text-small text-muted">{node.module.description}</span> : null}
            </div>
            {node.all.length === 0 ? (
              <p className="px-4 py-3 text-small text-muted">Coming soon.</p>
            ) : (
              <ol className={cx(!page && "px-0")}>
                {node.all.map((l) => {
                  const itemNo = l.is_intro ? "Intro" : `${mi + 1}.${node.items.indexOf(l) + 1}`;
                  const open = canOpen(l);
                  const testLocked = owns && l.kind === "test" && !done.has(l.id) && videosLeftBefore(curriculum.ordered, l.id, done).length > 0;
                  const current = l.id === currentId;
                  const state = done.has(l.id) ? "done" : current ? "current" : viewed.has(l.id) ? "viewed" : "todo";
                  const KindIcon = l.kind === "quiz" ? ListChecks : l.kind === "test" ? ClipboardCheck : PlayCircle;
                  const row = (
                    <>
                      {!open || testLocked ? (
                        <Lock className="size-3.5 shrink-0 text-faint" strokeWidth={1.75} aria-label={testLocked ? "Opens after the earlier videos" : "Locked"} />
                      ) : owns ? (
                        <span
                          aria-label={state === "done" ? (l.kind === "video" ? "Watched" : "Passed") : state === "current" ? "Current" : "Not completed"}
                          className={cx(
                            "size-2.5 shrink-0 rounded-full border-[1.5px]",
                            state === "done" && "border-success bg-success",
                            state === "current" && "border-accent",
                            (state === "viewed" || state === "todo") && "border-faint",
                          )}
                        />
                      ) : (
                        <PlayCircle className="size-3.5 shrink-0 text-accent" strokeWidth={1.75} aria-hidden="true" />
                      )}
                      <span className="label-mono num w-9 shrink-0 text-[11px] text-muted">{itemNo}</span>
                      <KindIcon className={cx("size-4 shrink-0", l.kind === "video" ? "text-faint" : "text-accent-text")} strokeWidth={1.75} aria-hidden="true" />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className={cx("break-words", page ? "text-[15px] leading-5 sm:text-[14px]" : "text-[14px] leading-5", current && "font-semibold", !open && "text-muted")}>
                          {l.title}
                        </span>
                        {l.kind !== "video" ? (
                          <span className="label-mono text-[10.5px] text-muted">
                            {l.kind === "quiz" ? "Practice quiz" : "Graded test"} · pass {l.pass_percent}%
                          </span>
                        ) : !owns && l.is_preview && page ? (
                          <span className="label-mono text-[11px] text-accent-text">Free preview</span>
                        ) : null}
                      </span>
                      <span className="label-mono num shrink-0 text-[11px] text-muted">{l.duration_seconds != null ? formatDuration(l.duration_seconds) : ""}</span>
                    </>
                  );
                  const cls = cx(
                    "flex items-center gap-2.5",
                    page ? "min-h-14 border-b border-line px-4 py-3 last:border-b-0" : "min-h-11 rounded-[6px] px-3 py-2",
                    current && "bg-sunken",
                  );
                  const href = signedIn ? `/courses/${slug}/${l.id}` : `/login?next=/courses/${slug}/${l.id}`;
                  return (
                    <li key={l.id}>
                      {open ? (
                        <Link href={href} aria-current={current ? "page" : undefined} className={cx(cls, !current && "hover:bg-sunken")}>
                          {row}
                        </Link>
                      ) : (
                        <div className={cls}>{row}</div>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** "12 videos · 3 quizzes · 1 graded test" */
export function countLabel(lessons: Lesson[]) {
  const n = (k: Lesson["kind"]) => lessons.filter((l) => l.kind === k).length;
  const parts = [
    [n("video"), "video", "videos"],
    [n("quiz"), "quiz", "quizzes"],
    [n("test"), "graded test", "graded tests"],
  ] as const;
  return parts
    .filter(([c]) => c > 0)
    .map(([c, one, many]) => `${c} ${c === 1 ? one : many}`)
    .join(" · ");
}
