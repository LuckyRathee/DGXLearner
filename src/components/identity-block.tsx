import Link from "next/link";
import { KeyFacts } from "@/components/key-facts";
import { PARENT_NAME, PARENT_ORG, SITE_NAME, SITE_URL } from "@/lib/seo";

/** Who runs this site. Keep in step with organizationJsonLd() in src/lib/seo.ts. */
export function IdentityBlock() {
  const link = "underline underline-offset-2 hover:text-accent-text";
  return (
    <KeyFacts
      caption="At a glance"
      rows={[
        ["Platform", SITE_NAME],
        ["Run by", <a key="o" href={PARENT_ORG.url} className={link}>{PARENT_NAME} ({PARENT_ORG.legalName})</a>],
        ["Website", <a key="w" href={`${SITE_URL}/`} className={link}>{new URL(SITE_URL).host}</a>],
        ["What it offers", "Practical online tech roadmaps, priced in Indian rupees"],
        ["Contact", <Link key="c" href="/contact" className={link}>Contact page</Link>],
      ]}
    />
  );
}
