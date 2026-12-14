import Link from "next/link";
import { KeyFacts } from "@/components/key-facts";
import { ORG_NAME, SITE_NAME, SITE_URL } from "@/lib/seo";

/** Who runs this site. Keep in step with organizationJsonLd() in src/lib/seo.ts. */
export function IdentityBlock() {
  return (
    <KeyFacts
      caption="At a glance"
      rows={[
        ["Organisation", ORG_NAME],
        ["Platform", SITE_NAME],
        ["Website", <a key="w" href={SITE_URL} className="underline underline-offset-2 hover:text-accent-text">{new URL(SITE_URL).host}</a>],
        ["What it offers", "Online courses in AI and engineering, priced in Indian rupees"],
        ["Contact", <Link key="c" href="/contact" className="underline underline-offset-2 hover:text-accent-text">Contact page</Link>],
      ]}
    />
  );
}
