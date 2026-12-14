import { requireAdmin } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Button, Card, Progress, Select, StatusLabel } from "@/components/ui";
import { formatAmount } from "@/lib/money";
import { detailsSummary } from "@/lib/profile-details";
import type { Course, Enrollment, Order, Profile } from "@/lib/types";
import { grantCourse, restoreCourse, revokeCourse } from "../actions";

export const metadata: Metadata = { title: "Learner" };

const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });
const sourceLabel: Record<string, string> = { purchase: "Bought", free_coupon: "100% coupon", admin_grant: "Granted by admin", free_course: "Free course" };

export default async function LearnerPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();
  const { data: person } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle<Profile>();
  if (!person) notFound();

  const [{ data: enr }, { data: courses }, { data: progress }, { data: orderRows }] = await Promise.all([
    supabase.from("enrollments").select("*").eq("user_id", id),
    supabase.from("courses").select("*, lessons(id)").order("position"),
    supabase.from("lesson_progress").select("course_id, completed_at").eq("user_id", id),
    supabase.from("orders").select("*").eq("user_id", id).order("created_at", { ascending: false }),
  ]);
  const enrollments = (enr ?? []) as Enrollment[];
  const all = (courses ?? []) as Array<Course & { lessons: { id: string }[] }>;
  const byId = new Map(all.map((c) => [c.id, c]));
  const doneCount = new Map<string, number>();
  (progress ?? []).forEach((p) => p.completed_at && doneCount.set(p.course_id, (doneCount.get(p.course_id) ?? 0) + 1));
  const ownedIds = new Set(enrollments.filter((e) => !e.revoked_at).map((e) => e.course_id));
  const grantable = all.filter((c) => !ownedIds.has(c.id) && c.status !== "archived");
  const orders = (orderRows ?? []) as Order[];

  return (
    <div className="flex max-w-[960px] flex-col gap-8">
      <div className="flex flex-col gap-3">
        <nav aria-label="Breadcrumb" className="text-small text-muted">
          <Link href="/admin/learners" className="hover:text-ink">Learners</Link> / {person.full_name || person.email}
        </nav>
        <div className="flex flex-col gap-0.5">
          <h1 className="text-[24px] leading-8 font-semibold tracking-[-0.01em] break-words sm:text-[28px] sm:leading-9">{person.full_name || person.email}</h1>
          <p className="text-small text-muted">{person.email} · joined {date.format(new Date(person.created_at))} · <span className="label-mono text-[11px]">{person.role}</span></p>
          <p className="text-small text-muted">{[detailsSummary(person), person.city].filter(Boolean).join(" · ") || "No profession details yet"}</p>
        </div>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-title font-semibold">Course access</h2>
        {enrollments.length ? (
          <ul className="overflow-hidden rounded-[8px] border border-line bg-surface">
            {enrollments.map((e) => {
              const c = byId.get(e.course_id);
              const total = c?.lessons.length ?? 0;
              const done = Math.min(doneCount.get(e.course_id) ?? 0, total);
              const pct = total ? Math.round((done / total) * 100) : 0;
              return (
                <li key={e.course_id} className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line px-4 py-3 last:border-b-0">
                  <div className="flex min-w-0 flex-[1_1_220px] flex-col">
                    <span className="font-medium">{c?.title ?? "Deleted course"}</span>
                    <span className="text-small text-muted">{sourceLabel[e.source]} · {date.format(new Date(e.granted_at))}{e.revoked_at ? " · Revoked" : ""}</span>
                  </div>
                  <div className="flex w-full flex-col gap-1 sm:w-48">
                    <Progress value={pct} height={2} tone={pct === 100 ? "success" : "accent"} />
                    <span className="num text-[12px] text-muted">{done} / {total} lessons</span>
                  </div>
                  {e.revoked_at ? (
                    <form action={restoreCourse.bind(null, id, e.course_id)}><Button size="sm" variant="secondary">Restore</Button></form>
                  ) : (
                    <form action={revokeCourse.bind(null, id, e.course_id)}><Button size="sm" variant="danger">Revoke</Button></form>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-muted">No courses yet.</p>
        )}
        {grantable.length ? (
          <Card className="flex flex-col gap-2 p-4">
            <form action={grantCourse.bind(null, id)} className="flex flex-wrap items-end gap-3">
              <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-1.5">
                <label htmlFor="grant" className="text-small font-medium">Grant access without payment</label>
                <Select id="grant" name="course_id" required defaultValue="">
                  <option value="" disabled>Choose a course</option>
                  {grantable.map((c) => (
                    <option key={c.id} value={c.id}>{c.title}</option>
                  ))}
                </Select>
              </div>
              <Button size="sm" className="h-[42px] max-sm:w-full">Grant access</Button>
            </form>
            <p className="text-small text-muted">For team members, sponsored learners or support cases. It&apos;s recorded with your name.</p>
          </Card>
        ) : null}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-title font-semibold">Orders</h2>
        {orders.length ? (
          <ul className="overflow-hidden rounded-[8px] border border-line bg-surface text-small">
            {orders.map((o) => (
              <li key={o.id} className="num grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 border-b border-line px-4 py-3 last:border-b-0 md:flex md:items-center md:gap-x-6">
                <span className="order-3 text-small text-muted md:order-none md:w-28">{date.format(new Date(o.paid_at ?? o.created_at))}</span>
                <span className="order-1 min-w-0 md:order-none md:flex-1">{o.course_title}</span>
                <span className="order-4 justify-self-end font-mono text-small text-muted md:order-none md:w-24 md:justify-self-auto">{o.coupon_code ?? ""}</span>
                <span className="order-2 text-right font-mono md:order-none md:w-20">{formatAmount(o.amount)}</span>
                <span className="order-5 md:order-none md:w-24"><StatusLabel status={o.status} /></span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">No orders.</p>
        )}
      </section>
    </div>
  );
}
