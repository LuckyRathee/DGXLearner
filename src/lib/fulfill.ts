import "server-only";
import { env } from "@/lib/env";
import { capturedPaymentId } from "@/lib/razorpay";
import { createAdminClient } from "@/lib/supabase/admin";
import type { EnrollmentSource, Order } from "@/lib/types";

/**
 * Mark an order paid and grant access. Safe to call more than once for the same order
 * (the Checkout callback and the webhook may both arrive): later calls only add access that is missing.
 */
export async function fulfillOrder(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
}): Promise<{ ok: boolean; order?: Order; reason?: string }> {
  const admin = createAdminClient();
  const { data: order } = await admin
    .from("orders")
    .select("*")
    .eq("razorpay_order_id", params.razorpayOrderId)
    .maybeSingle<Order>();
  if (!order) return { ok: false, reason: "order_not_found" };
  if (order.status === "paid") {
    // The first call may have stopped between marking the order paid and giving access.
    if (order.user_id && order.course_id) await grantAccess(order.user_id, order.course_id, "purchase", order.id, null, true);
    return { ok: true, order };
  }
  if (order.status === "refunded") return { ok: false, order, reason: "refunded" };

  const { data: updated, error } = await admin
    .from("orders")
    .update({ status: "paid", razorpay_payment_id: params.razorpayPaymentId, paid_at: new Date().toISOString() })
    .eq("id", order.id)
    .neq("status", "paid")
    .select("*")
    .maybeSingle<Order>();
  if (error) return { ok: false, order, reason: error.message };

  const paidOrder = updated ?? order;
  if (paidOrder.user_id && paidOrder.course_id) {
    await grantAccess(paidOrder.user_id, paidOrder.course_id, "purchase", paidOrder.id);
  }
  return { ok: true, order: paidOrder };
}

/**
 * Finishes a payment whose confirmation never reached this site. On a phone, switching to a UPI app can
 * close or reload the browser tab, so the buyer comes back having paid but without the course.
 * Returns true if the learner now has a paid order for the course.
 */
export async function recoverPayment(userId: string, courseId: string): Promise<boolean> {
  if (!env.razorpayConfigured()) return false;
  const { data: orders } = await createAdminClient()
    .from("orders")
    .select("razorpay_order_id")
    .eq("user_id", userId)
    .eq("course_id", courseId)
    .in("status", ["created", "failed"])
    .not("razorpay_order_id", "is", null)
    .gte("created_at", new Date(Date.now() - 3 * 86_400_000).toISOString())
    .order("created_at", { ascending: false })
    .limit(3);
  for (const { razorpay_order_id: id } of (orders ?? []) as Array<{ razorpay_order_id: string }>) {
    const paymentId = await capturedPaymentId(id);
    if (paymentId && (await fulfillOrder({ razorpayOrderId: id, razorpayPaymentId: paymentId })).ok) return true;
  }
  return false;
}

export async function grantAccess(
  userId: string,
  courseId: string,
  source: EnrollmentSource,
  orderId: string | null = null,
  grantedBy: string | null = null,
  /** Leave an existing enrollment alone, including one an admin has revoked. */
  onlyIfMissing = false,
) {
  const admin = createAdminClient();
  const { error } = await admin.from("enrollments").upsert(
    {
      user_id: userId,
      course_id: courseId,
      source,
      order_id: orderId,
      granted_by: grantedBy,
      granted_at: new Date().toISOString(),
      revoked_at: null,
    },
    { onConflict: "user_id,course_id", ignoreDuplicates: onlyIfMissing },
  );
  if (error) throw new Error(error.message);
}

/** Refund from the Razorpay dashboard → mark refunded and revoke the access that order gave. */
export async function refundOrder(razorpayPaymentId: string) {
  const admin = createAdminClient();
  const { data: order } = await admin
    .from("orders")
    .select("*")
    .eq("razorpay_payment_id", razorpayPaymentId)
    .maybeSingle<Order>();
  if (!order || order.status === "refunded") return;
  await admin.from("orders").update({ status: "refunded" }).eq("id", order.id);
  if (order.user_id && order.course_id) {
    await admin
      .from("enrollments")
      .update({ revoked_at: new Date().toISOString() })
      .eq("user_id", order.user_id)
      .eq("course_id", order.course_id)
      .eq("order_id", order.id);
  }
}
