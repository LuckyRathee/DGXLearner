import { requireAdmin } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Cover, EmptyState, LinkButton, PageHeader, StatusLabel, cx } from "@/components/ui";
import { formatPrice } from "@/lib/money";
import type { Course, CourseStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Courses" };

const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });
const filters: Array<{ key: "all" | CourseStatus; label: string }> = [
  { key: "all", label: "All" },
  { key: "published", label: "Published" },
  { key: "draft", label: "Draft" },
  { key: "archived", label: "Archived" },
];

export default async function AdminCourses({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const { status = "all" } = await searchParams;
  const supabase = await createClient();
  const [{ data }, { data: enrolled }] = await Promise.all([
    supabase.from("courses").select("*, lessons(id)").order("position").order("created_at"),
    supabase.from("enrollments").select("course_id").is("revoked_at", null),
  ]);
  const courses = (data ?? []) as Array<Course & { lessons: { id: string }[] }>;
  const learnerCount = new Map<string, number>();
  (enrolled ?? []).forEach((e) => learnerCount.set(e.course_id, (learnerCount.get(e.course_id) ?? 0) + 1));
  const counts = { all: courses.length, published: 0, draft: 0, archived: 0 } as Record<string, number>;
  courses.forEach((c) => counts[c.status]++);
  const shown = status === "all" ? courses : courses.filter((c) => c.status === status);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Courses"
        description="Create, price, publish and organise what learners see."
        actions={<LinkButton href="/admin/courses/new" size="sm">+ New course</LinkButton>}
      />
      <nav aria-label="Filter by status" className="scrollbar-none flex gap-6 overflow-x-auto border-b border-line text-[14px]">
        {filters.map((f) => (
          <Link
            key={f.key}
            href={f.key === "all" ? "/admin/courses" : `/admin/courses?status=${f.key}`}
            aria-current={status === f.key ? "page" : undefined}
            className={cx("-mb-px flex h-11 shrink-0 items-center whitespace-nowrap gap-1.5 border-b-2", status === f.key ? "border-ink font-medium" : "border-transparent text-muted hover:text-ink")}
          >
            {f.label} <span className="font-mono text-[12px] text-muted">{counts[f.key]}</span>
          </Link>
        ))}
      </nav>

      {courses.length === 0 ? (
        <EmptyState
          title="Create your first course"
          body="Add a title and price, then paste YouTube links for each lesson. Courses stay as drafts until you publish them."
          action={<LinkButton href="/admin/courses/new" size="sm">New course</LinkButton>}
        />
      ) : shown.length === 0 ? (
        <p className="text-muted">No {status} courses.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="rtable w-full md:min-w-[760px] border-separate border-spacing-0 overflow-clip rounded-[8px] border border-line bg-surface text-small">
            <thead>
              <tr className="label-mono text-[11px] text-muted">
                <th scope="col" style={{ width: "42%" }} className="border-b border-line bg-paper px-4 py-3 text-left font-medium">Course</th>
                <th scope="col" style={{ width: "13%" }} className="border-b border-line bg-paper px-4 py-3 text-left font-medium">Status</th>
                <th scope="col" style={{ width: "12%" }} className="border-b border-line bg-paper px-4 py-3 text-right font-medium">Price</th>
                <th scope="col" style={{ width: "10%" }} className="border-b border-line bg-paper px-4 py-3 text-right font-medium">Lessons</th>
                <th scope="col" style={{ width: "10%" }} className="border-b border-line bg-paper px-4 py-3 text-right font-medium">Learners</th>
                <th scope="col" style={{ width: "13%" }} className="border-b border-line bg-paper px-4 py-3 text-left font-medium">Updated</th>
              </tr>
            </thead>
            <tbody className="num">
              {shown.map((c) => (
                <tr key={c.id} className="hover:bg-paper/70">
                  <th scope="row" className="rt-main border-b border-line px-4 py-3 text-left font-normal">
                    <Link href={`/admin/courses/${c.id}`} className={cx("flex items-center gap-3", c.status === "archived" && "opacity-60")}>
                      <Cover title={c.title} size="sm" className="w-14 shrink-0 !p-1.5" />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-[14px] font-medium hover:text-accent-text">{c.title}</span>
                        <span className="truncate font-mono text-[11px] text-muted">/courses/{c.slug}</span>
                      </span>
                    </Link>
                  </th>
                  <td data-label="Status" className="border-b border-line px-4 py-3"><StatusLabel status={c.status} /></td>
                  <td data-label="Price" className="border-b border-line px-4 py-3 text-right font-mono">{formatPrice(c.price)}</td>
                  <td data-label="Lessons" className="border-b border-line px-4 py-3 text-right">{c.lessons.length}</td>
                  <td data-label="Learners" className="border-b border-line px-4 py-3 text-right">{learnerCount.get(c.id) ?? 0}</td>
                  <td data-label="Updated" className="border-b border-line px-4 py-3 text-muted">{date.format(new Date(c.updated_at))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
