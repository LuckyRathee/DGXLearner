import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { BUSINESS } from "@/lib/business";
import { IdentityBlock } from "@/components/identity-block";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Contact DGXAI",
  description:
    "Contact DGXAI, the team behind DGXLearner, about a course, a payment, a coupon or your account. Our support email and business details are on this page.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <LegalPage title="Contact">
      <p>Questions about a course, a payment or your account? We usually reply within one business day.</p>
      <h2>Email</h2>
      <p><a href={`mailto:${BUSINESS.email}`} className="underline">{BUSINESS.email}</a></p>
      <h2>Business details</h2>
      <p>
        {BUSINESS.name}<br />
        {BUSINESS.address}<br />
        <a href={`tel:${BUSINESS.phoneLink}`} className="underline">{BUSINESS.phone}</a>
      </p>
      <h2>About us</h2>
      <p>
        DGXAI runs DGXLearner, an online platform for practical tech courses. Read more{" "}
        <Link href="/about" className="underline">about DGXAI and DGXLearner</Link> or the{" "}
        <Link href="/faq" className="underline">frequently asked questions</Link>.
      </p>
      <IdentityBlock />
    </LegalPage>
  );
}
