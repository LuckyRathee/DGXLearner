/**
 * SEO, answer-engine and AI-search checks. No dependencies: `npm run test:seo`.
 *
 * Always runs:   page dates in src/lib/page-dates.json are not older than the last git change to their
 *                sources, and the brand spelling rules in src/lib/brand.ts.
 * With BASE_URL: checks a running site, e.g. after `npm run build && npm start`:
 *                BASE_URL=http://localhost:3000 npm run test:seo
 *                Every sitemap URL has <lastmod>, answers 200 without a redirect, has a matching canonical
 *                and og:url, one H1, and one JSON-LD @graph that parses, names DGXai as parent organisation,
 *                and whose FAQ text matches the visible text word for word.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const root = new URL("../", import.meta.url);
const pageDates = JSON.parse(readFileSync(new URL("src/lib/page-dates.json", root), "utf8"));
const SITE = "https://edu.dgxai.in";
const PARENT_ID = "https://dgxai.in/#organization";
const OLD_SPELLING = /(?<![\w/.@-])(DGXAI|DGXLearner)(?![\w/-]|\.\w)/;

describe("page dates", () => {
  let git = true;
  try {
    execFileSync("git", ["rev-parse", "--is-inside-work-tree"], { cwd: root, stdio: "ignore" });
  } catch {
    git = false;
  }
  for (const [path, { updated, sources }] of Object.entries(pageDates)) {
    it(`${path} is dated on or after its last change`, { skip: !git && "not a git checkout" }, () => {
      assert.match(updated, /^\d{4}-\d{2}-\d{2}$/);
      for (const file of sources) {
        const last = execFileSync("git", ["log", "-1", "--format=%cs", "--", file], { cwd: root, encoding: "utf8" }).trim();
        assert.ok(last, `${file} has no git history`);
        assert.ok(last <= updated, `${file} changed on ${last}, after ${path}'s date ${updated}: update src/lib/page-dates.json`);
      }
    });
  }
});

describe("brand spelling", async () => {
  let brandText;
  try {
    ({ brandText } = await import(new URL("src/lib/brand.ts", root)));
  } catch {
    // Importing TypeScript directly needs Node 23.6 or newer.
  }
  it("rewrites old spellings in text but not in URLs", { skip: !brandText && "needs Node 23.6+" }, () => {
    assert.equal(brandText("Does DGXLearner teach RAG?"), "Does DGX Learner teach RAG?");
    assert.equal(brandText("DGXLearner's course."), "DGX Learner's course.");
    assert.equal(brandText("By DGXAI team"), "By DGXai team");
    assert.equal(brandText("on DGXLearner."), "on DGX Learner.");
    assert.equal(brandText("https://github.com/LuckyRathee/DGXLearner/x.svg"), "https://github.com/LuckyRathee/DGXLearner/x.svg");
    assert.equal(brandText("[DGXLearner courses](/courses)"), "[DGX Learner courses](/courses)");
    assert.equal(brandText(null), null);
  });
});

/* ─── Running site ─────────────────────────────────────────────────────── */

const BASE = process.env.BASE_URL?.replace(/\/+$/, "");
const live = { skip: !BASE && "set BASE_URL to check a running site" };

const decode = (s) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
const squash = (s) => s.replace(/\s+/g, " ").trim();
const visibleText = (html) =>
  squash(decode(html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ")));
const attr = (html, re) => decode(html.match(re)?.[1] ?? "");
const local = (url) => (BASE ? url.replace(SITE, BASE) : url);

async function get(url) {
  const res = await fetch(local(url), { redirect: "manual", headers: { "user-agent": "seo-test" } });
  return { status: res.status, body: await res.text() };
}

describe("running site", live, async () => {
  const sitemap = BASE ? (await get(`${SITE}/sitemap.xml`)).body : "";
  const entries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => ({
    loc: m[1].match(/<loc>(.*?)<\/loc>/)?.[1],
    lastmod: m[1].match(/<lastmod>(.*?)<\/lastmod>/)?.[1],
  }));

  it("sitemap lists pages, each with a lastmod", () => {
    assert.ok(entries.length > 5, "sitemap has too few URLs");
    for (const e of entries) {
      assert.ok(e.lastmod && !Number.isNaN(Date.parse(e.lastmod)), `${e.loc} has no valid lastmod`);
      assert.ok(Date.parse(e.lastmod) <= Date.now() + 86_400_000, `${e.loc} lastmod is in the future`);
    }
    for (const path of Object.keys(pageDates)) {
      if (path === "/blog") continue; // listed only once the blog has a post
      assert.ok(entries.some((e) => e.loc === (path === "/" ? SITE : `${SITE}${path}`)), `${path} missing from the sitemap`);
    }
  });

  it("robots.txt points at the sitemap and keeps app pages out", async () => {
    const { body } = await get(`${SITE}/robots.txt`);
    assert.match(body, /^Sitemap: https:\/\/edu\.dgxai\.in\/sitemap\.xml$/m);
    for (const p of ["/admin", "/account", "/checkout", "/login", "/api"]) assert.match(body, new RegExp(`^Disallow: ${p}$`, "m"));
  });

  it("llms.txt names the site and its parent company", async () => {
    const { status, body } = await get(`${SITE}/llms.txt`);
    assert.equal(status, 200);
    assert.match(body, /^# DGX Learner\n/);
    assert.match(body, /DGXai/);
    assert.match(body, /https:\/\/dgxai\.in\//);
    assert.doesNotMatch(body.replace(/https?:\/\/\S+/g, ""), /DGXAI\b/);
  });

  const titles = new Map();
  for (const { loc } of entries) {
    it(`page ${loc.replace(SITE, "") || "/"}`, async () => {
      const { status, body: html } = await get(loc);
      assert.equal(status, 200, `${loc} answered ${status}`);

      const canonical = attr(html, /<link rel="canonical" href="([^"]+)"/);
      assert.equal(canonical, loc, "canonical differs from the sitemap URL");
      assert.equal(attr(html, /<meta property="og:url" content="([^"]+)"/), canonical, "og:url differs from canonical");
      assert.match(html, /<html lang="en-IN"/);
      assert.match(html, /<meta property="og:locale" content="en_IN"/);
      assert.match(html, /<meta name="twitter:card" content="summary_large_image"/);
      assert.match(html, /<meta property="og:image" content="https:\/\//);

      const title = attr(html, /<title>([^<]*)<\/title>/);
      const description = attr(html, /<meta name="description" content="([^"]*)"/);
      assert.ok(title.length <= 60, `title is ${title.length} characters: ${title}`);
      assert.ok(description.length >= 50 && description.length <= 160, `description is ${description.length} characters`);
      assert.ok(!titles.has(title), `title repeats ${titles.get(title)}`);
      titles.set(title, loc);
      assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1, "expected exactly one <h1>");

      const text = visibleText(html);
      // URLs keep their old paths, and the terms page names "DGXLearner" as an alias on purpose.
      const stray = text.replace(/https?:\/\/\S+/g, "").replace(/"DGXLearner"/g, "").match(OLD_SPELLING);
      assert.ok(!stray, `old brand spelling "${stray?.[0]}" in the page text`);

      const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
      assert.equal(blocks.length, 1, "expected one JSON-LD block");
      const graph = JSON.parse(blocks[0])["@graph"];
      assert.ok(Array.isArray(graph), "JSON-LD has no @graph");
      const org = graph.find((n) => n["@id"] === `${SITE}/#organization`);
      assert.equal(org?.name, "DGX Learner");
      assert.equal(org?.parentOrganization?.["@id"], PARENT_ID);
      assert.equal(org?.parentOrganization?.name, "DGXai");
      const page = graph.find((n) => n["@id"] === `${loc}#webpage`);
      assert.ok(page, "no WebPage node for this URL");
      assert.equal(page.url, loc);
      const ids = new Set(graph.map((n) => n["@id"]));
      if (page.breadcrumb) assert.ok(ids.has(page.breadcrumb["@id"]), "breadcrumb node missing");
      if (page.mainEntity?.["@id"]?.startsWith(loc)) assert.ok(ids.has(page.mainEntity["@id"]), "mainEntity node missing");

      for (const node of graph.filter((n) => [n["@type"]].flat().includes("FAQPage"))) {
        for (const q of node.mainEntity) {
          assert.ok(text.includes(squash(q.name)), `FAQ question not shown on the page: ${q.name}`);
          assert.ok(text.includes(squash(q.acceptedAnswer.text)), `FAQ answer differs from the page: ${q.name}`);
        }
      }
      const course = graph.find((n) => n["@type"] === "Course");
      if (course) {
        assert.equal(course.provider?.["@id"], `${SITE}/#organization`);
        assert.equal(course.provider?.parentOrganization?.["@id"], PARENT_ID);
        assert.ok(course.hasCourseInstance?.[0]?.courseMode, "CourseInstance has no courseMode");
        for (const offer of course.offers ?? []) {
          assert.equal(offer.priceCurrency, "INR");
          assert.match(offer.price, /^\d+\.\d{2}$/);
          assert.ok(offer.category && offer.availability);
        }
        assert.equal(course.aggregateRating, undefined, "no ratings without real reviews");
      }
      const post = graph.find((n) => n["@type"] === "BlogPosting");
      if (post) {
        for (const key of ["headline", "datePublished", "dateModified", "author", "image", "mainEntityOfPage"]) assert.ok(post[key], `BlogPosting has no ${key}`);
      }
    });
  }
});
