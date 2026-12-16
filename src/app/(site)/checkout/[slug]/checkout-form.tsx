"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, Lock } from "lucide-react";
import { Button, Input, LinkButton } from "@/components/ui";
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

export function CheckoutForm({
  courseId,
  price,
  initialCode,
  email,
  logoUrl,
  payments,
}: {
  courseId: string;
  price: number;
  initialCode?: string;
  email: string;
  logoUrl: string;
  /** "closed" until the Razorpay keys are set, "test" while they are test keys. */
  payments: "open" | "test" | "closed";
}) {
  const router = useRouter();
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
        image: logoUrl,
        theme: { color: "#161616", backdrop_color: "rgba(22, 22, 22, 0.72)" },
        handler: (r: RazorpayResponse) => {
          setPayError(null);
          setStatus("Confirming your payment…");
          startPay(async () => {
            const out = await confirmPayment(r);
            if (out?.error) {
              setStatus(null);
              setPayError(out.error);
            }
          });
        },
        // No `config`: Razorpay already puts UPI first, as tappable UPI apps on a phone and a QR code on a computer.
        // Closing the window may follow a payment finished in a UPI app: reloading the page data checks for one.
        modal: { ondismiss: () => router.refresh() },
      });
      rzp.on("payment.failed", () => {
        void markPaymentFailed(res.razorpayOrderId);
        setPayError("The payment didn't go through. No money was taken for this attempt. Try again or use another method.");
      });
      rzp.open();
    });
  }

  const free = quote.total === 0;
  const closed = payments === "closed" && !free;
  const busy = paying || applying || !!status;

  return (
    <section aria-label="Order summary" className="overflow-hidden rounded-[8px] border border-line bg-surface lg:sticky lg:top-24">
      <div className="flex flex-col gap-2 bg-theater p-5 text-white sm:p-6">
        <span className="text-small text-[#d3cfc6]">{free ? "Nothing to pay" : "Total to pay"}</span>
        <p className="num flex flex-wrap items-baseline gap-x-3 text-[40px] leading-[44px] font-semibold tracking-[-0.02em]" aria-live="polite">
          {formatAmount(quote.total)}
          {quote.discount ? (
            <s className="text-[17px] leading-6 font-normal tracking-normal text-[#a8a49b]">
              <span className="sr-only">Full price </span>
              {formatAmount(quote.listPrice)}
            </s>
          ) : null}
        </p>
        <span className="mt-1 h-0.5 w-6 bg-accent" aria-hidden="true" />
      </div>

      <div className="flex flex-col gap-5 p-5 sm:p-6">
        {price > 0 ? (
          <form onSubmit={apply} className="flex flex-col gap-1.5">
            <label htmlFor="coupon" className="text-small font-medium">Coupon code</label>
            {quote.code ? (
              <div role="status" className="flex min-h-11 items-center justify-between gap-3 rounded-[6px] border border-[#cfe3d7] bg-success-soft px-3 text-success">
                <span className="flex min-w-0 items-center gap-2 text-[14px]">
                  <Check className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span className="min-w-0 break-words">
                    <span className="font-mono font-medium">{quote.code}</span>
                    {quote.label ? ` · ${quote.label}` : ""}
                  </span>
                </span>
                <button type="button" onClick={removeCoupon} disabled={busy} className="-mr-1 min-h-9 px-1 text-small font-medium text-ink underline hover:text-accent-text disabled:opacity-50">
                  Remove
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Input
                  id="coupon"
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.toUpperCase());
                    setCouponError(null);
                  }}
                  placeholder="Optional"
                  autoComplete="off"
                  aria-invalid={!!couponError}
                  aria-describedby={couponError ? "coupon-error" : undefined}
                  className="h-11 min-w-0 font-mono uppercase placeholder:font-sans placeholder:normal-case"
                />
                <Button type="submit" variant="secondary" disabled={busy}>
                  {applying ? "Checking…" : "Apply"}
                </Button>
              </div>
            )}
            {couponError ? <p id="coupon-error" role="alert" className="text-small text-danger">{couponError}</p> : null}
          </form>
        ) : null}

        <dl className="num flex flex-col gap-2 border-t border-line pt-5 text-[14px]">
          <div className="flex justify-between gap-4"><dt className="text-muted">Course price</dt><dd>{formatAmount(quote.listPrice)}</dd></div>
          {quote.discount ? (
            <div className="flex justify-between gap-4 text-success"><dt>Discount</dt><dd>−{formatAmount(quote.discount)}</dd></div>
          ) : null}
          <div className="flex justify-between gap-4 font-semibold"><dt>Total</dt><dd>{formatAmount(quote.total)}</dd></div>
        </dl>

        <div className="flex flex-col gap-3">
          {closed ? (
            <>
              <p className="text-ink-2">Online payment isn&apos;t open yet. Contact us and we&apos;ll help you get access.</p>
              <LinkButton href="/contact" className="h-12 w-full">Contact us</LinkButton>
            </>
          ) : (
            <Button type="button" onClick={pay} disabled={busy} className="h-12 w-full text-[16px]">
              {status ?? (paying ? (free ? "Opening your course…" : "Opening payment…") : free ? "Get access" : `Pay ${formatAmount(quote.total)}`)}
            </Button>
          )}
          {payError ? <p role="alert" className="rounded-[6px] bg-danger-soft px-3 py-2.5 text-small text-danger">{payError}</p> : null}
          {payments === "test" && !free ? (
            <p className="rounded-[6px] bg-accent-soft px-3 py-2.5 text-small text-accent-text">Test mode: use a Razorpay test card. No real money is taken.</p>
          ) : null}
          {!free && !closed ? (
            <p className="flex gap-2 text-small text-muted">
              <Lock className="mt-0.5 size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              UPI, cards, netbanking and wallets, handled securely by Razorpay.
            </p>
          ) : null}
        </div>

        <p className="border-t border-line pt-4 text-small text-muted">
          The course will be added to <span className="font-medium break-all text-ink">{email}</span>. By continuing you agree to our{" "}
          <Link href="/terms" className="underline hover:text-ink">Terms</Link> and{" "}
          <Link href="/refunds" className="underline hover:text-ink">Refund policy</Link>.
        </p>
      </div>
    </section>
  );
}
