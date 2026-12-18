import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { BUSINESS } from "@/lib/business";
import { pageMetadata } from "@/lib/seo";

const description =
  "The terms of use for DGX Learner, the course platform of DGXai: your account, course access and licence, payments through Razorpay, coupons and refunds.";

export const metadata: Metadata = pageMetadata({ title: "Terms of use", description, path: "/terms" });

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" from={BUSINESS.policiesFrom} seo={{ path: "/terms", description }}>
      <p>These terms govern your use of this website and its courses. It is run by {BUSINESS.name} (also called &quot;DGXLearner&quot;, &quot;DGXai&quot; or &quot;we&quot; on this site).</p>
      <h2>Your account</h2>
      <p>You sign in with your email and password. We send a 6-digit code to confirm your email when you sign up and when you reset your password. Keep your password and your email account secure; you are responsible for activity on your account.</p>
      <h2>Courses and access</h2>
      <p>Buying a course gives you a personal, non-transferable licence to watch it for as long as DGX Learner operates. Sharing your account or redistributing course videos is not allowed and may lead to access being removed.</p>
      <h2>Payments</h2>
      <p>Prices are shown in Indian rupees. We do not charge GST, so the price shown is the full price you pay. Payments are processed by Razorpay. Coupons are subject to their stated limits and dates.</p>
      <h2>Refunds</h2>
      <p>See our <a href="/refunds" className="underline">refund policy</a>.</p>
      <h2>Contact</h2>
      <p><a href={`mailto:${BUSINESS.email}`} className="underline">{BUSINESS.email}</a> · {BUSINESS.address}</p>
    </LegalPage>
  );
}
