import "server-only";
import crypto from "node:crypto";
import { env } from "@/lib/env";

const API = "https://api.razorpay.com/v1";

function authHeader() {
  return "Basic " + Buffer.from(`${env.razorpayKeyId()}:${env.razorpayKeySecret()}`).toString("base64");
}

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  status: string;
}

/** Create a Razorpay order for an amount in paise. `receipt` must be ≤ 40 characters. */
export async function createRazorpayOrder(input: {
  amount: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrder> {
  const res = await fetch(`${API}/orders`, {
    method: "POST",
    headers: { Authorization: authHeader(), "Content-Type": "application/json" },
    body: JSON.stringify({ amount: input.amount, currency: "INR", receipt: input.receipt, notes: input.notes }),
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Razorpay order failed (${res.status}): ${body.slice(0, 300)}`);
  }
  return (await res.json()) as RazorpayOrder;
}

/** Id of the completed payment for an order, or null if it hasn't been paid (or Razorpay can't be reached). */
export async function capturedPaymentId(orderId: string): Promise<string | null> {
  try {
    const res = await fetch(`${API}/orders/${encodeURIComponent(orderId)}/payments`, {
      headers: { Authorization: authHeader() },
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const { items } = (await res.json()) as { items?: Array<{ id: string; order_id: string; status: string }> };
    return items?.find((p) => p.status === "captured" && p.order_id === orderId)?.id ?? null;
  } catch {
    return null;
  }
}

function safeEqualHex(a: string, b: string): boolean {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

/** Signature sent to the browser after a successful Checkout payment. */
export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string): boolean {
  const expected = crypto
    .createHmac("sha256", env.razorpayKeySecret())
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  return safeEqualHex(expected, signature);
}

/** X-Razorpay-Signature on webhooks, computed over the raw request body. */
export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  const expected = crypto.createHmac("sha256", env.razorpayWebhookSecret()).update(rawBody).digest("hex");
  return safeEqualHex(expected, signature);
}
