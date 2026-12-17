import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { JsonLd } from "@/components/json-ld";
import { ORG_NAME, SITE_NAME, SITE_URL, organizationJsonLd, websiteJsonLd } from "@/lib/seo";
import "./globals.css";

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const defaultTitle = `${SITE_NAME}: Practical Tech Courses by DGXAI`;
const defaultDescription =
  "Practical tech courses from DGXAI for learners in India. Project-first video lessons, progress tracking and prices in Indian rupees.";

// Icons come from the file conventions: src/app/icon.svg and src/app/apple-icon.tsx.
// Pages set their own canonical and og:url (see pageMetadata in src/lib/seo.ts), so none is set here.
// Share images come from src/app/opengraph-image.tsx (and per-course ones under /courses/[slug]).
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: { default: defaultTitle, template: `%s · ${SITE_NAME}` },
  description: defaultDescription,
  keywords: [
    "tech courses India",
    "online tech courses",
    "AI courses India",
    "AI engineering course",
    "AI engineer roadmap",
    "learn RAG",
    "LLM course",
    "AI agents course",
    "MCP",
    "online courses in rupees",
    "DGXAI",
    SITE_NAME,
    "DGXLearner",
  ],
  authors: [{ name: ORG_NAME, url: SITE_URL }],
  creator: ORG_NAME,
  publisher: ORG_NAME,
  formatDetection: { telephone: false, date: false, address: false, email: false, url: false },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_IN",
    title: defaultTitle,
    description: defaultDescription,
  },
  twitter: { card: "summary_large_image", title: defaultTitle, description: defaultDescription },
};

// viewportFit "cover" lets the bottom tab bar sit above the iPhone home indicator (env(safe-area-inset-*)).
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f7f6f3",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${plexSans.variable} ${plexMono.variable}`}>
      <body className="min-h-dvh bg-paper text-ink">
        <JsonLd data={{ "@context": "https://schema.org", "@graph": [organizationJsonLd(), websiteJsonLd()] }} />
        {children}
      </body>
    </html>
  );
}
