import { requireAdmin } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, EmptyState, PageHeader, StatusLabel, buttonClass, cx } from "@/components/ui";
import { formatAmount } from "@/lib/money";
import type { Order } from "@/lib/types";
import { rangeStart, RANGES, type RangeKey } from "./range";

export const metadata: Metadata = { title: "Sales" };

const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

export default async function SalesPage({ searchParams }: { searchParams: Promise<{ range?: string; status?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const range = (RANGES.some((r) => r.key === sp.range) ? sp.range : "30d") as RangeKey;
  const status = sp.status === "all" ? "all" : "paid";
  const supabase = await createClient();
  let q = supabase.from("orders").select("*, profiles(email, full_name)").order("created_at", { ascending: false }).limit(500);
  const from = rangeStart(range);
  if (from) q = q.gte("created_at", from.toISOString());
  q = status === "paid" ? q.in("status", ["paid", "refunded"]) : q;
  const { data } = await q;
  const orders = (data ?? []) as Array<Order & { profiles: { email: string; full_name: string | null } | null }>;
  const paid = orders.filter((o) => o.status === "paid");
  const revenue = paid.reduce((s, o) => s + o.amount, 0);
  const discounts = paid.reduce((s, o) => s + o.discount, 0);
  const refunded = orders.filter((o) => o.status === "refunded").reduce((s, o) => s + o.amount, 0);
  const qs = (patch: Record<string, string>) => new URLSearchParams({ range, status, ...patch }).toString();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Sales"
        description="Every order, newest first."
        actions={<a href={`/admin/sales/export?${qs({})}`} className={buttonClass("secondary", "sm")}>Export CSV</a>}
      />
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line">
        <nav aria-label="Date range" className="scrollbar-none -mx-4 flex max-w-[calc(100%+2rem)] gap-5 overflow-x-auto px-4 text-[14px] sm:mx-0 sm:max-w-full sm:px-0">
          {RANGES.map((r) => (
            <Link key={r.key} href={`/admin/sales?${qs({ range: r.key })}`} aria-current={range === r.key ? "page" : undefined}
              className={cx("-mb-px flex h-11 shrink-0 items-center whitespace-nowrap border-b-2", range === r.key ? "border-ink font-medium" : "border-transparent text-muted hover:text-ink")}>
              {r.label}
            </Link>
          ))}
        </nav>
        <Link href={`/admin/sales?${qs({ status: status === "paid" ? "all" : "paid" })}`} className="pb-2 text-small text-muted underline hover:text-ink">
          {status === "paid" ? "Include unpaid and failed attempts" : "Show paid only"}
        </Link>
      </div>

      <div className="num grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-4">
        {[
          ["Revenue", formatAmount(revenue)],
          ["Paid orders", String(paid.length)],
          ["Discounts given", formatAmount(discounts)],
          ["Refunded", formatAmount(refunded)],
        ].map(([label, value]) => (
          <Card key={label} className="flex flex-col gap-1 p-4">
            <span className="label-mono text-[11px] text-muted">{label}</span>
            <span className="font-mono text-[24px] leading-8 font-medium">{value}</span>
          </Card>
        ))}
      </div>

      {orders.length === 0 ? (
        <EmptyState title="No orders in this period" body="Try a longer date range." />
      ) : (
        <div className="overflow-x-auto">
          <table className="rtable w-full md:min-w-[860px] border-separate border-spacing-0 overflow-clip rounded-[8px] border border-line bg-surface text-small">
            <thead>
              <tr className="label-mono text-[11px] text-muted">
                <th scope="col" style={{ width: "18%" }} className="border-b border-line bg-paper px-4 py-3 text-left font-medium">Date</th>
                <th scope="col" style={{ width: "24%" }} className="border-b border-line bg-paper px-4 py-3 text-left font-medium">Learner</th>
                <th scope="col" style={{ width: "24%" }} className="border-b border-line bg-paper px-4 py-3 text-left font-medium">Course</th>
                <th scope="col" style={{ width: "12%" }} className="border-b border-line bg-paper px-4 py-3 text-left font-medium">Coupon</th>
                <th scope="col" style={{ width: "11%" }} className="border-b border-line bg-paper px-4 py-3 text-right font-medium">Amount</th>
                <th scope="col" style={{ width: "11%" }} className="border-b border-line bg-paper px-4 py-3 text-left font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="num">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td data-label="Date" className="border-b border-line px-4 py-3 text-muted">{date.format(new Date(o.paid_at ?? o.created_at))}</td>
                  <td className="rt-main border-b border-line px-4 py-3 font-medium">
                    {o.user_id ? (
                      <Link href={`/admin/learners/${o.user_id}`} className="hover:text-accent-text">{o.profiles?.full_name || o.profiles?.email}</Link>
                    ) : "Deleted user"}
                  </td>
                  <td data-label="Course" className="border-b border-line px-4 py-3">{o.course_title}</td>
                  <td data-label="Coupon" className="border-b border-line px-4 py-3 font-mono text-muted">{o.coupon_code ?? "—"}</td>
                  <td data-label="Amount" className="border-b border-line px-4 py-3 text-right font-mono">
                    {formatAmount(o.amount)}
                    {o.discount ? <span className="block text-[11px] text-muted">−{formatAmount(o.discount)}</span> : null}
                  </td>
                  <td data-label="Status" className="border-b border-line px-4 py-3"><StatusLabel status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-small text-muted">Refunds are issued from the Razorpay dashboard; the order updates here automatically and the learner loses access.</p>
    </div>
  );
}
