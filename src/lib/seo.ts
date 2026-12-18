import type { Metadata } from "next";
import { BUSINESS } from "@/lib/business";

/** The product name Google shows above each result. Keep it the same in titles, copy, JSON-LD and llms.txt. */
export const SITE_NAME = "DGX Learner";
/** Other spellings people search for. Used only as alternateName in JSON-LD, never in visible copy. */
export const SITE_ALT_NAMES = ["DGXLearner", "DGXai Learner"];
const PRODUCTION_URL = "https://edu.dgxai.in";

/**
 * The company that runs DGX Learner, as its own site (https://dgxai.in) describes itself. The @id is the
 * Organization node on dgxai.in, so search engines and AI answer engines join the two sites into one entity.
 */
export const PARENT_ORG = {
  "@type": "Organization",
  "@id": "https://dgxai.in/#organization",
  name: "DGXai",
  legalName: "Delta Global Xceleration",
  url: "https://dgxai.in/",
} as const;
export const PARENT_NAME = PARENT_ORG.name;
export const PARENT_TAGLINE = "AI and software for B2B teams";

/**
 * Public site address, no trailing slash. NEXT_PUBLIC_SITE_URL wins, except that a localhost value
 * is ignored in production builds so canonicals, the sitemap and JSON-LD never point at a dev machine.
 */
export const SITE_URL = (() => {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (!fromEnv) return PRODUCTION_URL;
  const local = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(fromEnv);
  return local && process.env.NODE_ENV === "production" ? PRODUCTION_URL : fromEnv;
})();

/**
 * Absolute URL of a page. The home page is `https://edu.dgxai.in` with no trailing slash, the form Next.js prints
 * in its canonical tag, so the canonical, og:url, sitemap and JSON-LD all use the same string.
 */
export function absoluteUrl(path = "/"): string {
  return path === "/" ? SITE_URL : `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** The site's home as an entity URL (organisation and website), written the way dgxai.in links to it. */
export const HOME_URL = `${SITE_URL}/`;
export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

export const SHARE_IMAGE_ALT = `${SITE_NAME} by ${PARENT_NAME}: practical courses for the tech industry`;

export const noIndex: Metadata["robots"] = { index: false, follow: false };

/** Titles longer than this drop the " · DGX Learner" suffix so search results don't cut them off. */
const MAX_TITLE = 60;
const TITLE_SUFFIX = ` · ${SITE_NAME}`;

/** "Title · DGX Learner" when that fits in 60 characters and the title doesn't already name the site; otherwise the title alone. */
export function pageTitle(title: string): Metadata["title"] {
  return title.includes(SITE_NAME) || title.length + TITLE_SUFFIX.length > MAX_TITLE ? { absolute: title } : title;
}

/**
 * Full metadata for a public page. Metadata merges shallowly, so every page sets the whole
 * openGraph and twitter objects here instead of relying on the root layout's.
 */
export function pageMetadata({
  title,
  description,
  path,
  type = "website",
  noindex = false,
  siteImage = true,
}: {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
  noindex?: boolean;
  /**
   * Point at the site-wide share image (src/app/opengraph-image.tsx). A page that sets openGraph
   * without images loses the inherited file-based image, so pages name it here. Pass false where
   * the segment has its own opengraph-image file (course and blog pages), so that file applies instead.
   */
  siteImage?: boolean;
}): Metadata {
  const og = siteImage ? { images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: SHARE_IMAGE_ALT }] } : {};
  const tw = siteImage ? { images: [{ url: "/twitter-image", width: 1200, height: 630, alt: SHARE_IMAGE_ALT }] } : {};
  const url = absoluteUrl(path);
  return {
    title: pageTitle(title),
    description,
    alternates: { canonical: url },
    openGraph: { type, siteName: SITE_NAME, locale: "en_IN", url, title, description, ...og },
    twitter: { card: "summary_large_image", title, description, ...tw },
    ...(noindex ? { robots: noIndex } : {}),
  };
}

/**
 * Join sentences into a meta description of at most `max` characters, skipping any part that
 * would overflow. Aim is 140–155 characters.
 */
export function fitDescription(parts: Array<string | null | undefined | false>, max = 155): string {
  let out = "";
  for (const raw of parts) {
    const part = raw ? raw.trim() : "";
    if (!part) continue;
    const next = out ? `${out} ${part}` : part;
    if (next.length <= max) out = next;
  }
  if (!out) {
    const first = parts.find((p): p is string => typeof p === "string" && p.trim().length > 0)?.trim() ?? "";
    out = first.length > max ? `${first.slice(0, max - 1).replace(/\s+\S*$/, "")}…` : first;
  }
  return out;
}

/* ─── JSON-LD ──────────────────────────────────────────────────────────── */
/*
 * Every public page prints one <script type="application/ld+json"> holding a single @graph (pageGraph):
 * the site's Organization and WebSite, the page itself, its breadcrumb and its main entity, joined by
 * stable @ids: `<url>#webpage`, `<url>#breadcrumb`, `<url>#course`, `<url>#post`, `<url>#faq`.
 */

export type JsonLdNode = Record<string, unknown>;

/** DGX Learner as an organisation: the course provider and publisher of this site, part of DGXai. */
export function organizationJsonLd(): JsonLdNode {
  return {
    "@type": "EducationalOrganization",
    "@id": ORG_ID,
    name: SITE_NAME,
    alternateName: SITE_ALT_NAMES,
    url: HOME_URL,
    description: `${SITE_NAME} is the online course platform of ${PARENT_NAME}: practical, self-paced tech courses for learners in India, priced in Indian rupees.`,
    logo: { "@type": "ImageObject", "@id": `${SITE_URL}/#logo`, url: absoluteUrl("/logo-mark.svg") },
    image: { "@id": `${SITE_URL}/#logo` },
    email: BUSINESS.email,
    telephone: BUSINESS.phoneLink,
    address: { "@type": "PostalAddress", addressLocality: "Delhi", addressCountry: "IN" },
    areaServed: { "@type": "Country", name: "India" },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: BUSINESS.email,
      telephone: BUSINESS.phoneLink,
      url: absoluteUrl("/contact"),
      areaServed: "IN",
      availableLanguage: ["en"],
    },
    parentOrganization: { ...PARENT_ORG },
    // TODO(owner): add DGX Learner's public profiles (LinkedIn, YouTube, X, Instagram...) as `sameAs: [...]`.
  };
}

export function websiteJsonLd(): JsonLdNode {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: SITE_NAME,
    alternateName: SITE_ALT_NAMES,
    url: HOME_URL,
    inLanguage: "en-IN",
    publisher: { "@id": ORG_ID },
  };
}

export function breadcrumbJsonLd(path: string, items: Array<{ name: string; path: string }>): JsonLdNode {
  return {
    "@type": "BreadcrumbList",
    "@id": `${absoluteUrl(path)}#breadcrumb`,
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/** Question and answer text must be exactly what the page shows (FaqList renders `a` verbatim). */
export function faqJsonLd(path: string, items: Array<{ q: string; a: string }>, extra: JsonLdNode = {}): JsonLdNode {
  const url = absoluteUrl(path);
  return {
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    url,
    isPartOf: { "@id": `${url}#webpage` },
    inLanguage: "en-IN",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
    ...extra,
  };
}

/**
 * The page's own node. `type` is the schema.org WebPage subtype (AboutPage, CollectionPage, ContactPage...).
 * `breadcrumb` links the page's BreadcrumbList; `mainEntity` and other extra fields pass straight through.
 */
export function webPageJsonLd({
  path,
  name,
  description,
  type = "WebPage",
  breadcrumb = true,
  ...extra
}: {
  path: string;
  name: string;
  description: string;
  type?: string | string[];
  breadcrumb?: boolean;
} & JsonLdNode): JsonLdNode {
  const url = absoluteUrl(path);
  return {
    "@type": type,
    "@id": `${url}#webpage`,
    url,
    name,
    description,
    inLanguage: "en-IN",
    isPartOf: { "@id": WEBSITE_ID },
    publisher: { "@id": ORG_ID },
    ...(breadcrumb ? { breadcrumb: { "@id": `${url}#breadcrumb` } } : {}),
    ...extra,
  };
}

/** One @graph for the whole page: the site-wide nodes first, then the page's own. */
export function pageGraph(...nodes: Array<JsonLdNode | null | undefined | false>) {
  return {
    "@context": "https://schema.org",
    "@graph": [organizationJsonLd(), websiteJsonLd(), ...nodes.filter((n): n is JsonLdNode => Boolean(n))],
  };
}
