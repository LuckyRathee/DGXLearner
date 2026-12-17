import type { Metadata } from "next";
import { BUSINESS } from "@/lib/business";

/** The name Google shows above each result. Keep it the same in the home page title and the JSON-LD. */
export const SITE_NAME = "DGX Learner";
export const ORG_NAME = "DGXAI";
const PRODUCTION_URL = "https://edu.dgxai.in";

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

export function absoluteUrl(path = "/"): string {
  return path === "/" ? SITE_URL : `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

export const SHARE_IMAGE_ALT = "DGX Learner by DGXAI: practical courses for the tech industry";

export const noIndex: Metadata["robots"] = { index: false, follow: false };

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
   * the segment has its own opengraph-image file (course pages), so that file applies instead.
   */
  siteImage?: boolean;
}): Metadata {
  const og = siteImage ? { images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: SHARE_IMAGE_ALT }] } : {};
  const tw = siteImage ? { images: [{ url: "/twitter-image", width: 1200, height: 630, alt: SHARE_IMAGE_ALT }] } : {};
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type, siteName: SITE_NAME, locale: "en_IN", url: path, title, description, ...og },
    twitter: { card: "summary_large_image", title, description, ...tw },
    ...(noindex ? { robots: noIndex } : {}),
  };
}

/**
 * Join sentences into a meta description of at most `max` characters, skipping any part that
 * would overflow. Aim is 140–160 characters.
 */
export function fitDescription(parts: Array<string | null | undefined | false>, max = 160): string {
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

export function organizationJsonLd() {
  return {
    "@type": "Organization",
    "@id": ORG_ID,
    name: ORG_NAME,
    url: SITE_URL,
    logo: { "@type": "ImageObject", url: absoluteUrl("/logo-mark.svg") },
    email: BUSINESS.email,
    telephone: BUSINESS.phoneLink,
    address: { "@type": "PostalAddress", addressLocality: "Delhi", addressCountry: "IN" },
    // TODO(owner): add DGXAI's public profiles (LinkedIn, YouTube, X, Instagram...) as `sameAs: [...]`.
  };
}

export function websiteJsonLd() {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: SITE_NAME,
    alternateName: ["DGXLearner", "DGXAI Learner"],
    url: `${SITE_URL}/`,
    inLanguage: "en-IN",
    publisher: { "@id": ORG_ID },
  };
}

export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function faqJsonLd(items: Array<{ q: string; a: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}
