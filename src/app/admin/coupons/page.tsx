import { requireAdmin } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { EmptyState, LinkButton, PageHeader, StatusLabel, cx } from "@/components/ui";
import { couponState, discountLabel } from "@/lib/coupons";
import type { Coupon } from "@/lib/types";

export const metadata: Metadata = { title: "Coupons" };

const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

export default async function CouponsPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  await requireAdmin();
  const { show = "all" } = await searchParams;
  const supabase = await createClient();
  const [{ data }, { data: usage }, { data: links }] = await Promise.all([
    supabase.from("coupons").select("*").order("created_at", { ascending: false }),
    supabase.from("coupon_usage").select("coupon_id, used"),
    supabase.from("coupon_courses").select("coupon_id"),
  ]);
  const coupons = (data ?? []) as Coupon[];
  const used = new Map((usage ?? []).map((u) => [u.coupon_id as string, Number(u.used)]));
  const courseCount = new Map<string, number>();
  (links ?? []).forEach((l) => courseCount.set(l.coupon_id, (courseCount.get(l.coupon_id) ?? 0) + 1));
  const shown = show === "all" ? coupons : coupons.filter((c) => couponState(c) === show);
  const tabs = ["all", "active", "paused", "expired"] as const;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Coupons" description="Discount codes learners enter at checkout." actions={<LinkButton href="/admin/coupons/new" size="sm">+ New coupon</LinkButton>} />
      <nav aria-label="Filter" className="scrollbar-none flex gap-6 overflow-x-auto border-b border-line text-[14px]">
        {tabs.map((t) => (
          <Link
            key={t}
            href={t === "all" ? "/admin/coupons" : `/admin/coupons?show=${t}`}
            aria-current={show === t ? "page" : undefined}
            className={cx("-mb-px flex h-11 shrink-0 items-center whitespace-nowrap border-b-2 capitalize", show === t ? "border-ink font-medium" : "border-transparent text-muted hover:text-ink")}
          >
            {t}
          </Link>
        ))}
      </nav>
      {coupons.length === 0 ? (
        <EmptyState
          title="Create your first coupon"
          body="Give a percent or fixed discount on every course or on selected ones, with limits and dates."
          action={<LinkButton href="/admin/coupons/new" size="sm">New coupon</LinkButton>}
        />
      ) : shown.length === 0 ? (
        <p className="text-muted">No {show} coupons.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="rtable w-full md:min-w-[760px] border-separate border-spacing-0 overflow-clip rounded-[8px] border border-line bg-surface text-small">
            <thead>
              <tr className="label-mono text-[11px] text-muted">
                <th scope="col" style={{ width: "20%" }} className="border-b border-line bg-paper px-4 py-3 text-left font-medium">Code</th>
                <th scope="col" style={{ width: "16%" }} className="border-b border-line bg-paper px-4 py-3 text-left font-medium">Discount</th>
                <th scope="col" style={{ width: "18%" }} className="border-b border-line bg-paper px-4 py-3 text-left font-medium">Applies to</th>
                <th scope="col" style={{ width: "14%" }} className="border-b border-line bg-paper px-4 py-3 text-right font-medium">Used</th>
                <th scope="col" style={{ width: "18%" }} className="border-b border-line bg-paper px-4 py-3 text-left font-medium">Valid until</th>
                <th scope="col" style={{ width: "14%" }} className="border-b border-line bg-paper px-4 py-3 text-left font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="num">
              {shown.map((c) => (
                <tr key={c.id} className="hover:bg-paper/70">
                  <th scope="row" className="rt-main border-b border-line px-4 py-3 text-left font-normal">
                    <Link href={`/admin/coupons/${c.id}`} className="flex flex-col">
                      <span className="font-mono text-[14px] font-medium hover:text-accent-text">{c.code}</span>
                      {c.note ? <span className="truncate text-[12px] text-muted">{c.note}</span> : null}
                    </Link>
                  </th>
                  <td data-label="Discount" className="border-b border-line px-4 py-3">{discountLabel(c)}</td>
                  <td data-label="Applies to" className="border-b border-line px-4 py-3 text-muted">
                    {c.applies_to === "all" ? "All courses" : `${courseCount.get(c.id) ?? 0} ${(courseCount.get(c.id) ?? 0) === 1 ? "course" : "courses"}`}
                  </td>
                  <td data-label="Used" className="border-b border-line px-4 py-3 text-right font-mono">
                    {used.get(c.id) ?? 0}{c.max_redemptions ? ` / ${c.max_redemptions}` : ""}
                  </td>
                  <td data-label="Valid until" className="border-b border-line px-4 py-3 text-muted">{c.expires_at ? date.format(new Date(c.expires_at)) : "No end date"}</td>
                  <td data-label="Status" className="border-b border-line px-4 py-3"><StatusLabel status={couponState(c)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
