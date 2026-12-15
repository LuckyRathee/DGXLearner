import Link from "next/link";
import { postDate, readingMinutes } from "@/lib/post-text";
import type { Post } from "@/lib/types";

export function PostCard({ post, level = 3 }: { post: Post; level?: 2 | 3 }) {
  const H = level === 2 ? "h2" : "h3";
  return (
    <article className="group relative flex min-w-0 flex-col gap-2.5 border-t border-line-strong pt-4">
      {post.cover_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.cover_url} alt="" loading="lazy" className="mb-1 aspect-video w-full rounded-[6px] object-cover" />
      ) : null}
      {post.topic ? <span className="label-mono text-accent-text">{post.topic}</span> : null}
      <H className="text-heading font-semibold break-words">
        {/* The link covers the whole card. */}
        <Link href={`/blog/${post.slug}`} className="group-hover:text-accent-text after:absolute after:inset-0">{post.title}</Link>
      </H>
      {post.excerpt ? <p className="text-ink-2">{post.excerpt}</p> : null}
      <p className="num text-small text-muted">
        {post.published_at ? <time dateTime={post.published_at}>{postDate(post.published_at)}</time> : "Draft"} · {readingMinutes(post.body)} min read
      </p>
    </article>
  );
}

export function PostGrid({ posts, level }: { posts: Post[]; level?: 2 | 3 }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-x-8 gap-y-10">
      {posts.map((p) => <PostCard key={p.id} post={p} level={level} />)}
    </div>
  );
}
