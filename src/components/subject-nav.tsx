import Link from "next/link";
import { cx } from "@/components/ui";
import type { Course } from "@/lib/types";

export function courseSubjects(courses: Course[]): string[] {
  return [...new Set(courses.map((c) => c.subject).filter(Boolean))].sort();
}

/** Links to /courses filtered by subject. Hidden until there are at least two subjects to choose from. */
export function SubjectNav({ subjects, active }: { subjects: string[]; active?: string | null }) {
  if (subjects.length < 2) return null;
  return (
    <nav aria-label="Subjects">
      <ul className="flex flex-wrap gap-2">
        {[null, ...subjects].map((s) => {
          const current = active !== undefined && active === s;
          return (
            <li key={s ?? "all"}>
              <Link
                href={s ? `/courses?subject=${encodeURIComponent(s)}` : "/courses"}
                aria-current={current ? "page" : undefined}
                className={cx(
                  "inline-flex min-h-9 items-center rounded-[6px] border px-3 text-[14px]",
                  current ? "border-ink bg-ink text-white" : "border-line bg-surface hover:border-line-strong hover:text-accent-text",
                )}
              >
                {s ?? "All subjects"}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
