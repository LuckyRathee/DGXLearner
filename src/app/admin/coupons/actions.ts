"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { rupeesToPaise } from "@/lib/money";
import type { ActionState } from "@/lib/types";

/** datetime-local input → ISO, interpreted in India time. */
function istToIso(local: string): string | null {
  if (!local) return null;
  const d = new Date(`${local}:00+05:30`);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

function readCoupon(form: FormData) {
  const fe: Record<string, string> = {};
  const code = String(form.get("code") ?? "").trim().toUpperCase();
  if (!/^[A-Z0-9_-]{3,32}$/.test(code)) fe.code = "Use 3–32 letters, numbers, - or _.";

  const discount_type = form.get("discount_type") === "fixed" ? "fixed" : "percent";
  const rawValue = String(form.get("discount_value") ?? "");
  let discount_value: number | null = null;
  if (discount_type === "percent") {
    const n = Number(rawValue);
    if (!Number.isInteger(n) || n < 1 || n > 100) fe.discount_value = "Enter a whole percent from 1 to 100.";
    else discount_value = n;
  } else {
    const p = rupeesToPaise(rawValue);
    if (p == null || p <= 0) fe.discount_value = "Enter an amount in rupees, like 500.";
    else discount_value = p;
  }

  const applies_to = form.get("applies_to") === "selected" ? "selected" : "all";
  const courseIds = form.getAll("course_ids").map(String).filter(Boolean);
  if (applies_to === "selected" && courseIds.length === 0) fe.course_ids = "Pick at least one course.";

  const maxRaw = String(form.get("max_redemptions") ?? "").trim();
  const max_redemptions = maxRaw ? Number(maxRaw) : null;
  if (max_redemptions != null && (!Number.isInteger(max_redemptions) || max_redemptions < 1)) fe.max_redemptions = "Enter a whole number, or leave empty for unlimited.";

  const per_user_limit = Number(form.get("per_user_limit") ?? 1);
  if (!Number.isInteger(per_user_limit) || per_user_limit < 1) fe.per_user_limit = "Enter a whole number of 1 or more.";

  const starts_at = istToIso(String(form.get("starts_at") ?? "")) ?? new Date().toISOString();
  const expires_at = istToIso(String(form.get("expires_at") ?? ""));
  if (expires_at && expires_at <= starts_at) fe.expires_at = "The end date must be after the start date.";

  if (Object.keys(fe).length) return { error: "Check the highlighted fields.", fieldErrors: fe } as const;
  return {
    data: {
      code,
      discount_type,
      discount_value: discount_value!,
      applies_to,
      max_redemptions,
      per_user_limit,
      starts_at,
      expires_at,
      is_active: form.get("is_active") === "on",
      note: String(form.get("note") ?? "").trim().slice(0, 200),
    },
    courseIds,
  } as const;
}

async function saveCourses(couponId: string, appliesTo: string, courseIds: readonly string[]) {
  const supabase = await createClient();
  await supabase.from("coupon_courses").delete().eq("coupon_id", couponId);
  if (appliesTo === "selected" && courseIds.length) {
    await supabase.from("coupon_courses").insert(courseIds.map((course_id) => ({ coupon_id: couponId, course_id })));
  }
}

export async function createCoupon(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = readCoupon(form);
  if ("error" in r) return { error: r.error, fieldErrors: r.fieldErrors };
  const supabase = await createClient();
  const { data, error } = await supabase.from("coupons").insert(r.data).select("id").single();
  if (error) {
    if (error.code === "23505") return { error: "A coupon with this code already exists.", fieldErrors: { code: "Already exists." } };
    return { error: "Couldn't create the coupon. Try again." };
  }
  await saveCourses(data.id, r.data.applies_to, r.courseIds);
  revalidatePath("/admin/coupons");
  redirect("/admin/coupons");
}

export async function updateCoupon(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = readCoupon(form);
  if ("error" in r) return { error: r.error, fieldErrors: r.fieldErrors };
  const supabase = await createClient();
  const { error } = await supabase.from("coupons").update(r.data).eq("id", id);
  if (error) {
    if (error.code === "23505") return { error: "A coupon with this code already exists.", fieldErrors: { code: "Already exists." } };
    return { error: "Couldn't save the coupon. Try again." };
  }
  await saveCourses(id, r.data.applies_to, r.courseIds);
  revalidatePath("/admin/coupons");
  revalidatePath(`/admin/coupons/${id}`);
  return { ok: true, message: "Coupon saved" };
}

export async function setCouponActive(id: string, active: boolean) {
  await requireAdmin();
  const supabase = await createClient();
  await supabase.from("coupons").update({ is_active: active }).eq("id", id);
  revalidatePath("/admin/coupons");
  revalidatePath(`/admin/coupons/${id}`);
}

export async function deleteCoupon(id: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("coupons").delete().eq("id", id);
  if (error) return { error: "This coupon has been used, so it's kept for your records. Pause it instead." };
  revalidatePath("/admin/coupons");
  redirect("/admin/coupons");
}
