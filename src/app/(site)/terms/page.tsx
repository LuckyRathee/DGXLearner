import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Terms of use",
  description:
    "The terms of use for DGXLearner, the online course platform of DGXAI: your account, course access and licence, payments through Razorpay, coupons and refunds.",
  path: "/terms",
});

// DRAFT TEMPLATE: have this reviewed before launch. Replace every [BRACKETED] value.
export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" updated="[DATE]">
      <p>These terms govern your use of DGXLearner, operated by [LEGAL ENTITY NAME] (&quot;DGXAI&quot;, &quot;we&quot;).</p>
      <h2>Your account</h2>
      <p>You sign in with your email and password. We send a 6-digit code to confirm your email when you sign up and when you reset your password. Keep your password and your email account secure; you are responsible for activity on your account.</p>
      <h2>Courses and access</h2>
      <p>Buying a course gives you a personal, non-transferable licence to watch it for as long as DGXLearner operates. Sharing your account or redistributing course videos is not allowed and may lead to access being removed.</p>
      <h2>Payments</h2>
      <p>Prices are shown in Indian rupees and include [applicable taxes / no taxes]. Payments are processed by Razorpay. Coupons are subject to their stated limits and dates.</p>
      <h2>Refunds</h2>
      <p>See our <a href="/refunds" className="underline">refund policy</a>.</p>
      <h2>Contact</h2>
      <p>[SUPPORT EMAIL] · [REGISTERED ADDRESS]</p>
    </LegalPage>
  );
}
