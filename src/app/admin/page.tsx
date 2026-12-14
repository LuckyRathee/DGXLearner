import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, EmptyState, LinkButton, PageHeader, StatusLabel } from "@/components/ui";
import { formatAmount } from "@/lib/money";
import type { Order } from "@/lib/types";

const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export default async function AdminOverview() {
  await requireAdmin();
  const supabase = await createClient();
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [{ data: monthOrders }, { count: learners }, { count: published }, { data: recent }] = await Promise.all([
    supabase.from("orders").select("amount").eq("status", "paid").gte("paid_at", monthStart.toISOString()),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "learner"),
    supabase.from("courses").select("id", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("orders").select("*, profiles(email, full_name)").in("status", ["paid", "refunded"]).order("created_at", { ascending: false }).limit(8),
  ]);

  const revenue = (monthOrders ?? []).reduce((s, o) => s + o.amount, 0);
  const sales = monthOrders?.length ?? 0;
  const orders = (recent ?? []) as Array<Order & { profiles: { email: string; full_name: string | null } | null }>;
  const stats = [
    { label: "Revenue this month", value: formatAmount(revenue) },
    { label: "Sales this month", value: String(sales) },
    { label: "Learners", value: String(learners ?? 0) },
    { label: "Published courses", value: String(published ?? 0) },
  ];

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Overview" actions={<LinkButton href="/admin/courses/new" size="sm">New course</LinkButton>} />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4">
        {stats.map((s) => (
          <Card key={s.label} className="flex flex-col gap-1 p-4">
            <span className="label-mono text-[11px] text-muted">{s.label}</span>
            <span className="num font-mono text-[26px] leading-9 font-medium">{s.value}</span>
          </Card>
        ))}
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-title font-semibold">Recent orders</h2>
          <Link href="/admin/sales" className="text-small text-muted hover:text-ink">All sales →</Link>
        </div>
        {orders.length ? (
          <ul className="overflow-hidden rounded-[8px] border border-line bg-surface">
            {orders.map((o) => (
              <li key={o.id} className="num grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 border-b border-line px-4 py-3 text-small last:border-b-0 md:flex md:items-center md:gap-x-5">
                <span className="order-5 text-[12px] text-muted md:order-none md:w-32 md:text-small">{date.format(new Date(o.paid_at ?? o.created_at))}</span>
                <span className="order-1 min-w-0 truncate font-medium md:order-none md:flex-1 md:font-normal">{o.profiles?.full_name || o.profiles?.email || "Deleted user"}</span>
                <span className="order-3 min-w-0 truncate text-muted md:order-none md:flex-1">{o.course_title}</span>
                <span className="order-6 text-right font-mono text-[12px] text-muted md:order-none md:w-20 md:text-left md:text-small">{o.coupon_code ?? ""}</span>
                <span className="order-2 text-right font-mono md:order-none md:w-20">{formatAmount(o.amount)}</span>
                <span className="order-4 justify-self-end md:order-none md:w-24 md:justify-self-auto"><StatusLabel status={o.status} /></span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No sales yet" body="Orders appear here as soon as someone buys a course." />
        )}
      </section>
    </div>
  );
}
