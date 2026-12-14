import { requireAdmin } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui";
import { CouponForm } from "../coupon-form";
import { createCoupon } from "../actions";

export const metadata: Metadata = { title: "New coupon" };

export default async function NewCouponPage() {
  await requireAdmin();
  const supabase = await createClient();
  const { data: courses } = await supabase.from("courses").select("id, title, price").neq("status", "archived").order("position");
  return (
    <div className="flex max-w-[720px] flex-col gap-6">
      <Link href="/admin/coupons" className="text-small text-muted hover:text-ink">← Coupons</Link>
      <PageHeader title="New coupon" />
      <CouponForm action={createCoupon} courses={courses ?? []} submitLabel="Create coupon" />
    </div>
  );
}
