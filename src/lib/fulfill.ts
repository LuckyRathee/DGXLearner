import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { EnrollmentSource, Order } from "@/lib/types";

/**
 * Mark an order paid and grant access. Safe to call more than once for the same order
 * (the Checkout callback and the webhook may both arrive): later calls do nothing.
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
  if (order.status === "paid") return { ok: true, order };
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

export async function grantAccess(
  userId: string,
  courseId: string,
  source: EnrollmentSource,
  orderId: string | null = null,
  grantedBy: string | null = null,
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
    { onConflict: "user_id,course_id" },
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
