import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { BUSINESS } from "@/lib/business";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Refund policy",
  description:
    "The refund and cancellation policy for DGXLearner courses from DGXAI: how to ask for a refund, how it is paid back through Razorpay, and what happens to access.",
  path: "/refunds",
});

export default function RefundsPage() {
  return (
    <LegalPage title="Refund and cancellation policy" from={BUSINESS.policiesFrom}>
      <p>You can ask for a full refund within 7 days of buying a course, if you have watched less than 20% of it.</p>
      <h2>How to ask for a refund</h2>
      <p>Email <a href={`mailto:${BUSINESS.email}`} className="underline">{BUSINESS.email}</a> from the address you bought with, and include the course name.</p>
      <h2>What happens next</h2>
      <p>Approved refunds go back to your original payment method through Razorpay, usually within 5 to 7 business days. Access to the course ends when the refund is issued.</p>
    </LegalPage>
  );
}
