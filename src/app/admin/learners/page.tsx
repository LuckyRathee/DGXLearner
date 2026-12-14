import { detailsSummary } from "@/lib/profile-details";
import { requireAdmin } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { EmptyState, PageHeader } from "@/components/ui";
import type { Profile } from "@/lib/types";

export const metadata: Metadata = { title: "Learners" };

const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default async function LearnersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin();
  const { q = "" } = await searchParams;
  const supabase = await createClient();
  let query = supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(300);
  const term = q.trim().replace(/[%,()]/g, "");
  if (term) query = query.or(`email.ilike.%${term}%,full_name.ilike.%${term}%`);
  const [{ data }, { data: enrolled }, { data: done }] = await Promise.all([
    query,
    supabase.from("enrollments").select("user_id").is("revoked_at", null),
    supabase.from("lesson_progress").select("user_id").not("completed_at", "is", null),
  ]);
  const people = (data ?? []) as Profile[];
  const owns = new Map<string, number>();
  (enrolled ?? []).forEach((e) => owns.set(e.user_id, (owns.get(e.user_id) ?? 0) + 1));
  const lessons = new Map<string, number>();
  (done ?? []).forEach((d) => lessons.set(d.user_id, (lessons.get(d.user_id) ?? 0) + 1));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Learners" description="Everyone who has signed in." />
      <form className="flex gap-2 sm:max-w-80" role="search">
        <label htmlFor="q" className="sr-only">Search learners</label>
        <input id="q" name="q" defaultValue={q} type="search" placeholder="Search by name or email" className="h-11 w-full rounded-[6px] border border-line-strong bg-surface px-3 text-[16px] sm:h-9 sm:text-small" />
      </form>
      {people.length === 0 ? (
        <EmptyState title={q ? "No matches" : "No learners yet"} body={q ? "Try another name or email." : "People appear here after they sign in for the first time."} />
      ) : (
        <div className="overflow-x-auto">
          <table className="rtable w-full md:min-w-[720px] border-separate border-spacing-0 overflow-clip rounded-[8px] border border-line bg-surface text-small">
            <thead>
              <tr className="label-mono text-[11px] text-muted">
                <th scope="col" style={{ width: "40%" }} className="border-b border-line bg-paper px-4 py-3 text-left font-medium">Learner</th>
                <th scope="col" style={{ width: "18%" }} className="border-b border-line bg-paper px-4 py-3 text-left font-medium">Joined</th>
                <th scope="col" style={{ width: "14%" }} className="border-b border-line bg-paper px-4 py-3 text-right font-medium">Courses</th>
                <th scope="col" style={{ width: "16%" }} className="border-b border-line bg-paper px-4 py-3 text-right font-medium">Lessons done</th>
                <th scope="col" style={{ width: "12%" }} className="border-b border-line bg-paper px-4 py-3 text-left font-medium">Role</th>
              </tr>
            </thead>
            <tbody className="num">
              {people.map((p) => (
                <tr key={p.id} className="hover:bg-paper/70">
                  <th scope="row" className="rt-main border-b border-line px-4 py-3 text-left font-normal">
                    <Link href={`/admin/learners/${p.id}`} className="flex flex-col">
                      <span className="font-medium hover:text-accent-text">{p.full_name || p.email}</span>
                      {p.full_name ? <span className="text-muted">{p.email}</span> : null}
                      {detailsSummary(p) ? <span className="text-[12px] text-faint">{detailsSummary(p)}</span> : null}
                    </Link>
                  </th>
                  <td data-label="Joined" className="border-b border-line px-4 py-3 text-muted">{date.format(new Date(p.created_at))}</td>
                  <td data-label="Courses" className="border-b border-line px-4 py-3 text-right">{owns.get(p.id) ?? 0}</td>
                  <td data-label="Lessons done" className="border-b border-line px-4 py-3 text-right">{lessons.get(p.id) ?? 0}</td>
                  <td data-label="Role" className="border-b border-line px-4 py-3 label-mono text-[11px] text-muted">{p.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
