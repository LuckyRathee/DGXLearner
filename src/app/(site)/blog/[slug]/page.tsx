import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaqList } from "@/components/faq-list";
import { JsonLd } from "@/components/json-ld";
import { PostBody } from "@/components/post-body";
import { PostGrid } from "@/components/post-card";
import { LinkButton } from "@/components/ui";
import { postDate, postSections, readingMinutes, wordCount } from "@/lib/post-text";
import { getPostBySlug, getPublishedPosts } from "@/lib/posts";
import { getPublishedCourses } from "@/lib/public-courses";
import {
  ORG_ID,
  PARENT_NAME,
  PARENT_ORG,
  SITE_NAME,
  WEBSITE_ID,
  absoluteUrl,
  breadcrumbJsonLd,
  faqJsonLd,
  pageGraph,
  pageMetadata,
  webPageJsonLd,
} from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

/** A byline naming DGX Learner or DGXai is the organisation itself; any other byline is a person. */
function authorNode(name: string) {
  if (name.startsWith(SITE_NAME)) return { "@id": ORG_ID };
  if (new RegExp(`^${PARENT_NAME}\\b`, "i").test(name)) return { ...PARENT_ORG };
  return { "@type": "Person", name };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return { title: "Post not found", robots: { index: false, follow: false } };
  // The share image comes from ./opengraph-image.tsx.
  const base = pageMetadata({
    title: post.title,
    description: post.excerpt || post.title,
    path: `/blog/${post.slug}`,
    noindex: post.status !== "published",
    siteImage: false,
  });
  return {
    ...base,
    authors: [{ name: post.author_name }],
    openGraph: {
      ...base.openGraph,
      type: "article",
      publishedTime: post.published_at ?? undefined,
      modifiedTime: post.updated_at,
      section: post.topic || undefined,
    },
  };
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();

  const published = post.status === "published";
  const path = `/blog/${post.slug}`;
  const url = absoluteUrl(path);
  const sections = postSections(post.body);
  // The post's own related course; else a published course its text links to; else one on the same subject.
  const ownCourse = post.courses?.status === "published" ? post.courses : null;
  const catalogue = ownCourse ? [] : (await getPublishedCourses()).map((c) => c.course);
  const course =
    ownCourse ??
    catalogue.find((c) => post.body.includes(`/courses/${c.slug}`)) ??
    (post.topic ? catalogue.find((c) => c.subject === post.topic) : undefined) ??
    null;
  const others = (await getPublishedPosts()).filter((p) => p.id !== post.id);
  const related = [...others.filter((p) => post.topic && p.topic === post.topic), ...others.filter((p) => !post.topic || p.topic !== post.topic)].slice(0, 3);
  const date = post.published_at ? postDate(post.published_at) : null;
  const updated = postDate(post.updated_at);

  return (
    <main className="site-container flex flex-col gap-14 pt-5 pb-16 sm:pt-8 sm:pb-24">
      {published ? (
        <>
          <JsonLd
            data={pageGraph(
              webPageJsonLd({
                path,
                name: post.title,
                description: post.excerpt || post.title,
                mainEntity: { "@id": `${url}#post` },
                ...(post.published_at ? { datePublished: post.published_at } : {}),
                dateModified: post.updated_at,
              }),
              breadcrumbJsonLd(path, [{ name: "Home", path: "/" }, { name: "Blog", path: "/blog" }, { name: post.title, path }]),
              {
                "@type": "BlogPosting",
                "@id": `${url}#post`,
                url,
                mainEntityOfPage: { "@id": `${url}#webpage` },
                headline: post.title,
                description: post.excerpt,
                image: post.cover_url ?? absoluteUrl("/opengraph-image"),
                ...(post.published_at ? { datePublished: post.published_at } : {}),
                dateModified: post.updated_at,
                author: authorNode(post.author_name),
                publisher: { "@id": ORG_ID },
                isPartOf: [{ "@id": WEBSITE_ID }, { "@id": `${absoluteUrl("/blog")}#blog` }],
                inLanguage: "en-IN",
                wordCount: wordCount(post.body),
                ...(post.topic ? { articleSection: post.topic } : {}),
                ...(post.takeaways.length ? { abstract: post.takeaways.join(" ") } : {}),
                ...(course ? { mentions: { "@id": `${absoluteUrl(`/courses/${course.slug}`)}#course` } } : {}),
              },
              post.faqs.length ? faqJsonLd(path, post.faqs) : null,
            )}
          />
        </>
      ) : null}

      <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,1fr)_260px]">
        <article className="mx-auto flex w-full max-w-[720px] min-w-0 flex-col gap-8">
          {!published ? (
            <p role="status" className="rounded-[8px] border border-line-strong bg-surface px-4 py-3 text-small">
              This is a preview of a draft. Only admins can see it.{" "}
              <Link href={`/admin/blog/${post.id}`} className="underline underline-offset-2 hover:text-accent-text">Edit the post</Link>
            </p>
          ) : null}
          <header className="flex flex-col gap-3">
            <nav aria-label="Breadcrumb" className="text-small text-muted">
              <Link href="/blog" className="hover:text-ink">Blog</Link>
              {post.topic ? <> / <Link href={`/blog?topic=${encodeURIComponent(post.topic)}`} className="hover:text-ink">{post.topic}</Link></> : null}
            </nav>
            <h1 className="text-display font-semibold tracking-[-0.01em] break-words">{post.title}</h1>
            {post.excerpt ? <p className="text-[17px] leading-7 text-ink-2">{post.excerpt}</p> : null}
            <p className="num text-small text-muted">
              By {post.author_name}
              {date ? <> · <time dateTime={post.published_at!}>{date}</time></> : null}
              {date && updated !== date ? <> · Updated <time dateTime={post.updated_at}>{updated}</time></> : null}
              {" "}· {readingMinutes(post.body)} min read
            </p>
          </header>
          {post.cover_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={post.cover_url} alt={post.cover_alt} fetchPriority="high" className="h-auto w-full rounded-[8px]" />
          ) : null}
          {post.takeaways.length ? (
            <section aria-labelledby="takeaways" className="flex flex-col gap-2.5 rounded-[8px] border border-line bg-surface p-4 sm:p-5">
              <h2 id="takeaways" className="text-heading font-semibold">Key takeaways</h2>
              <ul className="flex list-disc flex-col gap-1.5 pl-5 text-ink-2">
                {post.takeaways.map((t) => <li key={t}>{t}</li>)}
              </ul>
            </section>
          ) : null}
          <PostBody markdown={post.body} />
          {post.faqs.length ? (
            <section aria-labelledby="post-faq" className="flex flex-col gap-5 border-t border-line pt-8">
              <h2 id="post-faq" className="scroll-mt-24 text-title font-semibold">Common questions</h2>
              <FaqList items={post.faqs} />
            </section>
          ) : null}
          {course ? (
            <aside aria-label="Related course" className="flex flex-wrap items-center justify-between gap-4 rounded-[8px] bg-theater p-5 text-white sm:p-6">
              <div className="flex max-w-[46ch] min-w-0 flex-col gap-1">
                <p className="text-heading font-semibold">{course.title}</p>
                {course.summary ? <p className="text-small text-[#d3cfc6]">{course.summary}</p> : null}
              </div>
              <LinkButton href={`/courses/${course.slug}`} variant="secondary" size="sm">See the course</LinkButton>
            </aside>
          ) : null}
        </article>

        {sections.length > 2 ? (
          <nav aria-label="On this page" className="max-lg:hidden">
            <div className="sticky top-24 flex flex-col gap-3 border-l border-line pl-5 text-small">
              <p className="font-medium">On this page</p>
              <ul className="flex flex-col gap-2">
                {sections.map((s, i) => (
                  <li key={`${s.id}-${i}`}><a href={`#${s.id}`} className="text-muted hover:text-ink">{s.title}</a></li>
                ))}
                {post.faqs.length ? <li><a href="#post-faq" className="text-muted hover:text-ink">Common questions</a></li> : null}
              </ul>
            </div>
          </nav>
        ) : null}
      </div>

      {related.length ? (
        <section aria-labelledby="more-posts" className="flex flex-col gap-6">
          <h2 id="more-posts" className="text-title font-semibold">More from the blog</h2>
          <PostGrid posts={related} />
        </section>
      ) : null}
    </main>
  );
}
