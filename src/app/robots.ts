import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

/**
 * Lesson players live at /courses/<slug>/<lesson id>. The last Disallow rule matches only paths with a
 * second slash after /courses/, so course pages (/courses/<slug>, no trailing slash) stay crawlable.
 * The longer Allow rules win over it for each course's share image (longest match wins).
 */
const disallow = [
  "/admin",
  "/account",
  "/home",
  "/checkout",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/welcome",
  "/auth",
  "/api",
  "/courses/*/",
];
const allow = ["/", "/courses/*/opengraph-image", "/courses/*/twitter-image"];

/**
 * Search and AI answer-engine crawlers, all welcome on public pages. A named group ignores the "*" group,
 * so each repeats the rules.
 */
const namedBots = [
  "Googlebot",
  "Bingbot",
  "Applebot",
  "DuckDuckBot",
  "DuckAssistBot",
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Meta-ExternalAgent",
  "Amazonbot",
  "MistralAI-User",
  "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow, disallow },
      { userAgent: namedBots, allow, disallow },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: absoluteUrl("/"),
  };
}
