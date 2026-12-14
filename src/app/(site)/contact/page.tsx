import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Contact" };

// Replace every [BRACKETED] value before launch.
export default function ContactPage() {
  return (
    <LegalPage title="Contact" updated="[DATE]">
      <p>Questions about a course, a payment or your account? We usually reply within one business day.</p>
      <h2>Email</h2>
      <p>[SUPPORT EMAIL]</p>
      <h2>Business details</h2>
      <p>[LEGAL ENTITY NAME]<br />[REGISTERED ADDRESS]<br />[PHONE]</p>
    </LegalPage>
  );
}
