import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Refund policy" };

// DRAFT TEMPLATE: set your real policy before launch. Replace every [BRACKETED] value.
export default function RefundsPage() {
  return (
    <LegalPage title="Refund and cancellation policy" updated="[DATE]">
      <p>[YOUR POLICY, for example: You can ask for a full refund within 7 days of purchase if you have watched less than 20% of the course.]</p>
      <h2>How to ask for a refund</h2>
      <p>Email [SUPPORT EMAIL] from the address you bought with, and include the course name.</p>
      <h2>What happens next</h2>
      <p>Approved refunds go back to your original payment method through Razorpay, usually within [5–7] business days. Access to the course ends when the refund is issued.</p>
    </LegalPage>
  );
}
