"use client";

import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { Button, Card, Input } from "@/components/ui";
import { formatAmount } from "@/lib/money";
import { applyCoupon, confirmPayment, markPaymentFailed, startCheckout, type QuoteResult } from "../actions";

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayInstance = { open: () => void; on: (event: string, cb: (r: unknown) => void) => void };
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

function loadRazorpay(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export function CheckoutForm({ courseId, price, initialCode }: { courseId: string; price: number; initialCode?: string }) {
  const [code, setCode] = useState(initialCode ?? "");
  const [quote, setQuote] = useState<QuoteResult>({ ok: true, listPrice: price, discount: 0, total: price, code: null });
  const [couponError, setCouponError] = useState<string | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [applying, startApply] = useTransition();
  const [paying, startPay] = useTransition();

  function apply(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return setCouponError("Enter a code first.");
    setCouponError(null);
    startApply(async () => {
      const q = await applyCoupon(courseId, code);
      if (!q.ok) {
        setCouponError(q.error ?? "This code isn't valid.");
        setQuote({ ok: true, listPrice: price, discount: 0, total: price, code: null });
      } else setQuote(q);
    });
  }

  function removeCoupon() {
    setQuote({ ok: true, listPrice: price, discount: 0, total: price, code: null });
    setCode("");
    setCouponError(null);
  }

  function pay() {
    setPayError(null);
    startPay(async () => {
      const res = await startCheckout(courseId, quote.code);
      if (!res || res.kind === "error") {
        setPayError(res?.error ?? "Something went wrong. Try again.");
        return;
      }
      const ok = await loadRazorpay();
      if (!ok || !window.Razorpay) {
        setPayError("Couldn't load the payment window. Check your connection or disable ad blockers, then try again.");
        return;
      }
      const rzp = new window.Razorpay({
        key: res.keyId,
        order_id: res.razorpayOrderId,
        amount: res.amount,
        currency: "INR",
        name: "DGXAI",
        description: res.courseTitle,
        prefill: { email: res.email, name: res.name ?? undefined },
        theme: { color: "#161616" },
        handler: (r: RazorpayResponse) => {
          setStatus("Confirming your payment…");
          startPay(async () => {
            const out = await confirmPayment(r);
            if (out?.error) {
              setStatus(null);
              setPayError(out.error);
            }
          });
        },
        modal: { ondismiss: () => setStatus(null) },
      });
      rzp.on("payment.failed", () => {
        void markPaymentFailed(res.razorpayOrderId);
        setPayError("The payment didn't go through. No money was taken for this attempt. Try again or use another method.");
      });
      rzp.open();
    });
  }

  const free = quote.total === 0;

  return (
    <div className="grid items-start gap-6 sm:gap-8 lg:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className="flex min-w-0 flex-col gap-3">
        <form onSubmit={apply} className="flex flex-col gap-1.5">
          <label htmlFor="coupon" className="text-small font-medium">Coupon code</label>
          <div className="flex gap-2">
            <Input
              id="coupon"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                setCouponError(null);
              }}
              placeholder="LAUNCH30"
              autoComplete="off"
              className="min-w-0 font-mono uppercase sm:max-w-[280px]"
              disabled={!!quote.code}
            />
            {quote.code ? (
              <Button type="button" variant="secondary" size="sm" className="h-auto" onClick={removeCoupon}>Remove</Button>
            ) : (
              <Button type="submit" variant="secondary" size="sm" className="h-auto" disabled={applying}>
                {applying ? "Checking…" : "Apply"}
              </Button>
            )}
          </div>
          {couponError ? <p role="alert" className="text-small text-danger">{couponError}</p> : null}
          {quote.code ? (
            <p role="status" className="flex items-center gap-1.5 text-small text-success">
              <Check className="size-3.5" strokeWidth={2} aria-hidden="true" />
              {quote.code} applied{quote.label ? `: ${quote.label}` : ""}
            </p>
          ) : null}
        </form>
      </div>

      <Card className="flex flex-col gap-4 p-4 sm:max-w-[420px] sm:p-5 lg:sticky lg:top-24 lg:max-w-none">
        <span className="label-mono text-muted">Order</span>
        <dl className="num flex flex-col gap-2 text-[14px]">
          <div className="flex justify-between"><dt className="text-muted">Price</dt><dd className="font-mono">{formatAmount(quote.listPrice)}</dd></div>
          {quote.discount ? (
            <div className="flex justify-between text-accent-text"><dt>{quote.code}</dt><dd className="font-mono">−{formatAmount(quote.discount)}</dd></div>
          ) : null}
          <div className="mt-1 flex items-baseline justify-between border-t border-line pt-3">
            <dt className="font-medium">Total</dt>
            <dd className="font-mono text-[24px] leading-8 font-medium">{formatAmount(quote.total)}</dd>
          </div>
        </dl>
        <Button type="button" onClick={pay} disabled={paying || applying}>
          {status ?? (paying ? "Opening payment…" : free ? "Get access" : `Pay ${formatAmount(quote.total)}`)}
        </Button>
        {payError ? <p role="alert" className="text-small text-danger">{payError}</p> : null}
        {!free ? <p className="text-small text-muted">UPI, cards, netbanking and wallets. Payments are processed securely by Razorpay.</p> : null}
      </Card>
    </div>
  );
}
