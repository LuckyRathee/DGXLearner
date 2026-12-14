import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Privacy policy",
  description:
    "How DGXLearner by DGXAI handles your data: what we collect (email, name, purchases, progress), why we use it, which providers we rely on, and how to delete it.",
  path: "/privacy",
});

// DRAFT TEMPLATE: have this reviewed before launch. Replace every [BRACKETED] value.
export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="[DATE]">
      <p>[LEGAL ENTITY NAME] runs DGXLearner. This page explains what we collect and why.</p>
      <h2>What we collect</h2>
      <ul>
        <li>Your email address, your name and your password (stored only in scrambled, hashed form by Supabase).</li>
        <li>What you tell us at sign-up about what you do: whether you study or work, your college, course and year or your role and company, and optionally your city. You can change these on your Account page.</li>
        <li>Your purchases, coupon use and lesson progress.</li>
        <li>Payment details are handled by Razorpay; we never see or store your card or UPI details.</li>
      </ul>
      <h2>How we use it</h2>
      <p>To sign you in, give you access to the courses you bought, show your progress, and send receipts and essential account emails.</p>
      <h2>Service providers</h2>
      <p>Supabase (database and sign-in), Razorpay (payments), Zoho (email), Cloudflare (hosting) and YouTube (video playback).</p>
      <h2>Your choices</h2>
      <p>To see, correct or delete your data, email [SUPPORT EMAIL].</p>
    </LegalPage>
  );
}
