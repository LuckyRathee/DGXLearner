"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { quoteCourse } from "@/lib/pricing";
import { createRazorpayOrder, verifyPaymentSignature } from "@/lib/razorpay";
import { fulfillOrder, grantAccess } from "@/lib/fulfill";
import { env } from "@/lib/env";
import type { Course } from "@/lib/types";

async function loadCourse(courseId: string): Promise<Course | null> {
  const admin = createAdminClient();
  const { data } = await admin.from("courses").select("*").eq("id", courseId).eq("status", "published").maybeSingle<Course>();
  return data;
}

export type QuoteResult = {
  ok: boolean;
  error?: string;
  listPrice: number;
  discount: number;
  total: number;
  code: string | null;
  label?: string;
};

export async function applyCoupon(courseId: string, code: string): Promise<QuoteResult> {
  const profile = await requireUser();
  const course = await loadCourse(courseId);
  if (!course) return { ok: false, error: "This course isn't available.", listPrice: 0, discount: 0, total: 0, code: null };
  const res = await quoteCourse(course, profile.id, code);
  const q = res.quote;
  if (!res.ok) return { ok: false, error: res.error, listPrice: q.listPrice, discount: 0, total: q.listPrice, code: null };
  const c = q.coupon;
  return {
    ok: true,
    listPrice: q.listPrice,
    discount: q.discount,
    total: q.total,
    code: c?.code ?? null,
    label: c ? (c.discount_type === "percent" ? `${c.discount_value}% off` : "Discount applied") : undefined,
  };
}

export type StartCheckoutResult =
  | { kind: "razorpay"; keyId: string; razorpayOrderId: string; amount: number; courseTitle: string; email: string; name: string | null }
  | { kind: "error"; error: string };

/** Create the order on the server with a server-computed price. ₹0 totals are granted directly. */
export async function startCheckout(courseId: string, code: string | null): Promise<StartCheckoutResult> {
  const profile = await requireUser();
  const course = await loadCourse(courseId);
  if (!course) return { kind: "error", error: "This course isn't available to buy right now." };

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("enrollments")
    .select("course_id")
    .eq("user_id", profile.id)
    .eq("course_id", course.id)
    .is("revoked_at", null)
    .maybeSingle();
  if (existing) redirect(`/courses/${course.slug}`);

  const res = await quoteCourse(course, profile.id, code);
  if (!res.ok) return { kind: "error", error: res.error };
  const q = res.quote;

  if (q.total === 0) {
    // Free (price 0) or 100% coupon: record a ₹0 paid order so coupon usage counts, then grant access.
    const { data: order, error } = await admin
      .from("orders")
      .insert({
        user_id: profile.id,
        course_id: course.id,
        course_title: course.title,
        coupon_id: q.coupon?.id ?? null,
        coupon_code: q.coupon?.code ?? null,
        list_price: q.listPrice,
        discount: q.discount,
        amount: 0,
        status: "paid",
        paid_at: new Date().toISOString(),
      })
      .select("id")
      .single();
    if (error || !order) return { kind: "error", error: "Couldn't complete your enrollment. Try again." };
    await grantAccess(profile.id, course.id, q.coupon ? "free_coupon" : "free_course", order.id);
    redirect(`/courses/${course.slug}?welcome=1`);
  }

  if (!env.razorpayConfigured()) {
    return { kind: "error", error: "Online payments aren't open yet. Check back soon, or contact us to get access." };
  }

  const { data: order, error } = await admin
    .from("orders")
    .insert({
      user_id: profile.id,
      course_id: course.id,
      course_title: course.title,
      coupon_id: q.coupon?.id ?? null,
      coupon_code: q.coupon?.code ?? null,
      list_price: q.listPrice,
      discount: q.discount,
      amount: q.total,
      status: "created",
    })
    .select("id")
    .single();
  if (error || !order) return { kind: "error", error: "Couldn't start checkout. Try again." };

  try {
    const rp = await createRazorpayOrder({
      amount: q.total,
      receipt: order.id.slice(0, 40),
      notes: { order_id: order.id, course: course.slug, user_id: profile.id },
    });
    await admin.from("orders").update({ razorpay_order_id: rp.id }).eq("id", order.id);
    return {
      kind: "razorpay",
      keyId: env.razorpayKeyId(),
      razorpayOrderId: rp.id,
      amount: q.total,
      courseTitle: course.title,
      email: profile.email,
      name: profile.full_name,
    };
  } catch (e) {
    console.error(e);
    await admin.from("orders").update({ status: "failed" }).eq("id", order.id);
    return { kind: "error", error: "The payment service didn't respond. Try again in a moment." };
  }
}

/** Called by the Razorpay Checkout success handler. The webhook confirms the same payment too. */
export async function confirmPayment(input: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): Promise<{ error: string } | void> {
  const profile = await requireUser();
  if (!verifyPaymentSignature(input.razorpay_order_id, input.razorpay_payment_id, input.razorpay_signature)) {
    return { error: "We couldn't verify this payment. If money was taken, it will be confirmed automatically within a few minutes." };
  }
  const res = await fulfillOrder({ razorpayOrderId: input.razorpay_order_id, razorpayPaymentId: input.razorpay_payment_id });
  if (!res.ok || !res.order || res.order.user_id !== profile.id) {
    return { error: "Payment received, but we couldn't unlock the course yet. Refresh in a minute or contact us." };
  }
  const admin = createAdminClient();
  const { data: course } = await admin.from("courses").select("slug").eq("id", res.order.course_id!).single();
  redirect(`/courses/${course?.slug ?? ""}?welcome=1`);
}

export async function markPaymentFailed(razorpayOrderId: string) {
  const profile = await requireUser();
  const admin = createAdminClient();
  await admin
    .from("orders")
    .update({ status: "failed" })
    .eq("razorpay_order_id", razorpayOrderId)
    .eq("user_id", profile.id)
    .eq("status", "created");
}
