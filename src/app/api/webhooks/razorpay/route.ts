import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { fulfillOrder, refundOrder } from "@/lib/fulfill";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Razorpay webhook. Configure in Razorpay Dashboard → Webhooks:
 *   URL: https://<your-domain>/api/webhooks/razorpay
 *   Events: payment.captured, order.paid, payment.failed, refund.processed
 *   Secret: same value as RAZORPAY_WEBHOOK_SECRET
 */
export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  if (!signature || !verifyWebhookSignature(raw, signature)) {
    return NextResponse.json({ error: "invalid signature" }, { status: 400 });
  }

  type Payload = {
    event: string;
    payload: {
      payment?: { entity: { id: string; order_id: string } };
      refund?: { entity: { payment_id: string } };
    };
  };
  const body = JSON.parse(raw) as Payload;
  const payment = body.payload.payment?.entity;

  try {
    switch (body.event) {
      case "payment.captured":
      case "order.paid":
        if (payment?.order_id) await fulfillOrder({ razorpayOrderId: payment.order_id, razorpayPaymentId: payment.id });
        break;
      case "payment.failed":
        if (payment?.order_id) {
          await createAdminClient()
            .from("orders")
            .update({ status: "failed" })
            .eq("razorpay_order_id", payment.order_id)
            .eq("status", "created");
        }
        break;
      case "refund.processed":
        if (body.payload.refund?.entity.payment_id) await refundOrder(body.payload.refund.entity.payment_id);
        break;
    }
  } catch (e) {
    console.error("Razorpay webhook error", e);
    // 500 makes Razorpay retry later.
    return NextResponse.json({ error: "processing failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
