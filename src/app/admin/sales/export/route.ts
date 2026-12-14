import { NextResponse, type NextRequest } from "next/server";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Order } from "@/lib/types";
import { rangeStart, RANGES, type RangeKey } from "../range";

function csvCell(v: unknown) {
  const s = v == null ? "" : String(v);
  // Neutralise spreadsheet formulas and quote everything.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(request: NextRequest) {
  const profile = await getProfile();
  if (profile?.role !== "admin") return NextResponse.json({ error: "Not allowed" }, { status: 403 });

  const sp = request.nextUrl.searchParams;
  const range = (RANGES.some((r) => r.key === sp.get("range")) ? sp.get("range") : "30d") as RangeKey;
  const supabase = await createClient();
  let q = supabase.from("orders").select("*, profiles(email, full_name)").order("created_at", { ascending: false });
  const from = rangeStart(range);
  if (from) q = q.gte("created_at", from.toISOString());
  if (sp.get("status") !== "all") q = q.in("status", ["paid", "refunded"]);
  const { data } = await q;
  const rows = (data ?? []) as Array<Order & { profiles: { email: string; full_name: string | null } | null }>;

  const header = ["order_id", "date", "status", "email", "name", "course", "coupon", "list_price_inr", "discount_inr", "amount_inr", "razorpay_payment_id"];
  const lines = rows.map((o) =>
    [
      o.id,
      o.paid_at ?? o.created_at,
      o.status,
      o.profiles?.email,
      o.profiles?.full_name,
      o.course_title,
      o.coupon_code,
      (o.list_price / 100).toFixed(2),
      (o.discount / 100).toFixed(2),
      (o.amount / 100).toFixed(2),
      o.razorpay_payment_id,
    ].map(csvCell).join(","),
  );
  const body = [header.join(","), ...lines].join("\r\n");
  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="dgxlearner-sales-${range}.csv"`,
    },
  });
}
