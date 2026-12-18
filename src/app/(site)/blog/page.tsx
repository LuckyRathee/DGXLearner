import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { PostGrid } from "@/components/post-card";
import { EmptyState, LinkButton, cx } from "@/components/ui";
import { getPublishedPosts } from "@/lib/posts";
import { ORG_ID, SITE_NAME, WEBSITE_ID, absoluteUrl, breadcrumbJsonLd, pageGraph, pageMetadata, webPageJsonLd } from "@/lib/seo";

const title = "Tech skills and careers blog";
const description =
  "Plain-English guides to working in tech from DGX Learner: what things mean, what to learn first, how to build real projects and how to show your work.";

type Props = { searchParams: Promise<{ topic?: string | string[] }> };

export async function generateMetadata(): Promise<Metadata> {
  const posts = await getPublishedPosts();
  return {
    ...pageMetadata({ title, description, path: "/blog", noindex: posts.length === 0 }),
    alternates: { canonical: absoluteUrl("/blog"), types: { "application/rss+xml": "/blog/feed.xml" } },
  };
}

export default async function BlogPage({ searchParams }: Props) {
  const { topic } = await searchParams;
  const posts = await getPublishedPosts();
  const topics = [...new Set(posts.map((p) => p.topic).filter(Boolean))].sort();
  const active = typeof topic === "string" && topics.includes(topic) ? topic : null;
  const shown = active ? posts.filter((p) => p.topic === active) : posts;
  const chip = "inline-flex min-h-9 items-center rounded-[6px] border px-3 text-[14px]";

  return (
    <main className="site-container flex flex-col gap-10 pt-8 pb-16 sm:pt-12 sm:pb-24">
      {posts.length ? (
        <>
          <JsonLd
            data={pageGraph(
              webPageJsonLd({
                path: "/blog",
                type: "CollectionPage",
                name: `${title} · ${SITE_NAME}`,
                description,
                mainEntity: { "@id": `${absoluteUrl("/blog")}#blog` },
                dateModified: posts.reduce((d, p) => (p.updated_at > d ? p.updated_at : d), posts[0].updated_at),
              }),
              breadcrumbJsonLd("/blog", [{ name: "Home", path: "/" }, { name: "Blog", path: "/blog" }]),
              {
                "@type": "Blog",
                "@id": `${absoluteUrl("/blog")}#blog`,
                url: absoluteUrl("/blog"),
                name: `${SITE_NAME} blog`,
                description,
                inLanguage: "en-IN",
                isPartOf: { "@id": WEBSITE_ID },
                publisher: { "@id": ORG_ID },
                blogPost: posts.map((p) => ({
                  "@type": "BlogPosting",
                  "@id": `${absoluteUrl(`/blog/${p.slug}`)}#post`,
                  headline: p.title,
                  url: absoluteUrl(`/blog/${p.slug}`),
                  datePublished: p.published_at,
                  dateModified: p.updated_at,
                })),
              },
            )}
          />
        </>
      ) : null}
      <div className="flex flex-col gap-1.5">
        <h1 className="text-display font-semibold tracking-[-0.01em]">{title}</h1>
        <p className="max-w-[60ch] text-muted">Plain-English guides to tech skills: what things mean, what to learn first, and how to build them.</p>
      </div>
      {topics.length > 1 ? (
        <nav aria-label="Topics">
          <ul className="flex flex-wrap gap-2">
            {[null, ...topics].map((t) => (
              <li key={t ?? "all"}>
                <Link
                  href={t ? `/blog?topic=${encodeURIComponent(t)}` : "/blog"}
                  aria-current={active === t ? "page" : undefined}
                  className={cx(chip, active === t ? "border-ink bg-ink text-white" : "border-line bg-surface hover:border-line-strong hover:text-accent-text")}
                >
                  {t ?? "All posts"}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      {shown.length ? (
        <PostGrid posts={shown} level={2} />
      ) : (
        <EmptyState
          title="The first posts are on the way"
          body="Until then, the glossary explains the terms our AI courses use."
          action={<LinkButton href="/learn/glossary" variant="secondary" size="sm">Open the glossary</LinkButton>}
        />
      )}
    </main>
  );
}
