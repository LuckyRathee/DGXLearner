import { requireAdmin } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StatusLabel } from "@/components/ui";
import { couponState, discountLabel } from "@/lib/coupons";
import { formatAmount } from "@/lib/money";
import type { Coupon, Order } from "@/lib/types";
import { CouponForm } from "../coupon-form";
import { updateCoupon } from "../actions";
import { CouponDanger } from "./coupon-danger";

export const metadata: Metadata = { title: "Edit coupon" };

const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default async function EditCouponPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();
  const { data: coupon } = await supabase.from("coupons").select("*").eq("id", id).maybeSingle<Coupon>();
  if (!coupon) notFound();
  const [{ data: courses }, { data: links }, { data: orderRows }] = await Promise.all([
    supabase.from("courses").select("id, title, price").neq("status", "archived").order("position"),
    supabase.from("coupon_courses").select("course_id").eq("coupon_id", id),
    supabase.from("orders").select("*, profiles(email)").eq("coupon_id", id).eq("status", "paid").order("paid_at", { ascending: false }),
  ]);
  const orders = (orderRows ?? []) as Array<Order & { profiles: { email: string } | null }>;
  const revenue = orders.reduce((s, o) => s + o.amount, 0);
  const given = orders.reduce((s, o) => s + o.discount, 0);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <nav aria-label="Breadcrumb" className="text-small text-muted">
          <Link href="/admin/coupons" className="hover:text-ink">Coupons</Link> / {coupon.code}
        </nav>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-mono text-[24px] leading-8 font-medium break-all sm:text-[28px] sm:leading-9">{coupon.code}</h1>
          <StatusLabel status={couponState(coupon)} />
          <span className="text-muted">{discountLabel(coupon)}</span>
        </div>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
          <CouponForm
            action={updateCoupon.bind(null, coupon.id)}
            coupon={coupon}
            courses={courses ?? []}
            selectedCourseIds={(links ?? []).map((l) => l.course_id)}
            submitLabel="Save coupon"
          />
        </div>
        <aside className="flex min-w-0 flex-col gap-4">
          <div className="num grid grid-cols-2 gap-3">
            <div className="rounded-[8px] border border-line bg-surface p-3">
              <span className="label-mono text-[11px] text-muted">Used</span>
              <p className="font-mono text-[22px]">{orders.length}{coupon.max_redemptions ? ` / ${coupon.max_redemptions}` : ""}</p>
            </div>
            <div className="rounded-[8px] border border-line bg-surface p-3">
              <span className="label-mono text-[11px] text-muted">Revenue</span>
              <p className="font-mono text-[22px]">{formatAmount(revenue)}</p>
            </div>
            <div className="col-span-2 rounded-[8px] border border-line bg-surface p-3">
              <span className="label-mono text-[11px] text-muted">Discount given</span>
              <p className="font-mono text-[22px]">{formatAmount(given)}</p>
            </div>
          </div>
          <section className="flex flex-col gap-2">
            <h2 className="text-heading font-semibold">Orders with this code</h2>
            {orders.length ? (
              <ul className="overflow-hidden rounded-[8px] border border-line bg-surface text-small">
                {orders.slice(0, 20).map((o) => (
                  <li key={o.id} className="num flex flex-col border-b border-line px-3 py-2 last:border-b-0">
                    <span className="truncate">{o.profiles?.email ?? "Deleted user"}</span>
                    <span className="text-muted">{o.course_title} · {formatAmount(o.amount)} · {date.format(new Date(o.paid_at ?? o.created_at))}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-small text-muted">Not used yet.</p>
            )}
          </section>
          <CouponDanger id={coupon.id} used={orders.length} active={coupon.is_active} />
        </aside>
      </div>
    </div>
  );
}
