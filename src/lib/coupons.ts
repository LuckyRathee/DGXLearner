import { formatAmount } from "@/lib/money";
import type { Coupon } from "@/lib/types";

export function couponState(c: Pick<Coupon, "expires_at" | "is_active">): "active" | "paused" | "expired" {
  if (c.expires_at && new Date(c.expires_at) <= new Date()) return "expired";
  return c.is_active ? "active" : "paused";
}

export function discountLabel(c: Pick<Coupon, "discount_type" | "discount_value">) {
  return c.discount_type === "percent" ? `${c.discount_value}% off` : `${formatAmount(c.discount_value)} off`;
}
