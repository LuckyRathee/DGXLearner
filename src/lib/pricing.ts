import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Coupon, Course } from "@/lib/types";

export interface Quote {
  listPrice: number;
  discount: number;
  total: number;
  coupon: Coupon | null;
}

export type CouponCheck = { ok: true; quote: Quote } | { ok: false; error: string; quote: Quote };

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });

export function normalizeCode(code: string): string {
  return code.trim().toUpperCase();
}

export function discountFor(coupon: Pick<Coupon, "discount_type" | "discount_value">, price: number): number {
  const raw =
    coupon.discount_type === "percent" ? Math.round((price * coupon.discount_value) / 100) : coupon.discount_value;
  return Math.max(0, Math.min(price, raw));
}

/**
 * Work out what a user pays for a course, optionally with a coupon.
 * Runs with the service role: coupons are not readable by learners.
 * Always call this again when creating an order — never trust a price from the browser.
 */
export async function quoteCourse(course: Course, userId: string, rawCode?: string | null): Promise<CouponCheck> {
  const base: Quote = { listPrice: course.price, discount: 0, total: course.price, coupon: null };
  const code = rawCode ? normalizeCode(rawCode) : "";
  if (!code) return { ok: true, quote: base };

  const admin = createAdminClient();
  const { data: coupon } = await admin.from("coupons").select("*").eq("code", code).maybeSingle<Coupon>();
  const now = new Date();

  if (!coupon || !coupon.is_active || new Date(coupon.starts_at) > now) {
    return { ok: false, error: "This code isn't valid.", quote: base };
  }
  if (coupon.expires_at && new Date(coupon.expires_at) <= now) {
    return { ok: false, error: `This code expired on ${dateFmt.format(new Date(coupon.expires_at))}.`, quote: base };
  }
  if (coupon.applies_to === "selected") {
    const { data: link } = await admin
      .from("coupon_courses")
      .select("course_id")
      .eq("coupon_id", coupon.id)
      .eq("course_id", course.id)
      .maybeSingle();
    if (!link) return { ok: false, error: "This code doesn't apply to this course.", quote: base };
  }
  if (coupon.max_redemptions != null) {
    const { count } = await admin
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("coupon_id", coupon.id)
      .eq("status", "paid");
    if ((count ?? 0) >= coupon.max_redemptions) {
      return { ok: false, error: "This code has been fully used.", quote: base };
    }
  }
  const { count: mine } = await admin
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("coupon_id", coupon.id)
    .eq("user_id", userId)
    .eq("status", "paid");
  if ((mine ?? 0) >= coupon.per_user_limit) {
    return { ok: false, error: "You've already used this code.", quote: base };
  }

  const discount = discountFor(coupon, course.price);
  return { ok: true, quote: { listPrice: course.price, discount, total: course.price - discount, coupon } };
}
