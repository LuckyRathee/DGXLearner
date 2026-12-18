import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { BUSINESS } from "@/lib/business";
import { IdentityBlock } from "@/components/identity-block";
import { pageMetadata } from "@/lib/seo";

const title = "Contact DGX Learner";
const description =
  "Contact DGX Learner, the course platform of DGXai, about a course, a payment, a coupon or your account. Support email, phone and business details.";

export const metadata: Metadata = pageMetadata({ title, description, path: "/contact" });

export default function ContactPage() {
  return (
    <LegalPage title={title} seo={{ path: "/contact", description, type: "ContactPage", crumb: "Contact" }}>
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
        DGX Learner is the online course platform of DGXai. Read more{" "}
        <Link href="/about" className="underline">about DGX Learner and DGXai</Link> or the{" "}
        <Link href="/faq" className="underline">frequently asked questions</Link>.
      </p>
      <IdentityBlock />
    </LegalPage>
  );
}
