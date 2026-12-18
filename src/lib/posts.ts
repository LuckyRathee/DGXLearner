import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { brandFields, brandText } from "@/lib/brand";
import { PUBLIC_CACHE_SECONDS, PUBLIC_POSTS_TAG } from "@/lib/public-cache";
import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import type { Post } from "@/lib/types";

export type PostWithCourse = Post & { courses: { slug: string; title: string; summary: string; status: string } | null };

/** Current brand spelling in every text field a visitor or a search engine sees (src/lib/brand.ts). */
function brandPost<T extends Post>(post: T): T {
  const out = brandFields(post, ["title", "excerpt", "body", "topic", "author_name", "cover_alt"]);
  out.takeaways = (post.takeaways ?? []).map((t) => brandText(t));
  out.faqs = (post.faqs ?? []).map((f) => ({ q: brandText(f.q), a: brandText(f.a) }));
  return out;
}

/** Throws on any error, so a database problem is never remembered. */
const loadPublished = unstable_cache(
  async (limit: number | null): Promise<Post[]> => {
    let q = createPublicClient()
      .from("posts")
      .select("*")
      .eq("status", "published")
      .order("published_at", { ascending: false });
    if (limit) q = q.limit(limit);
    const { data, error } = await q;
    if (error) throw error;
    return data as Post[];
  },
  ["published-posts"],
  { tags: [PUBLIC_POSTS_TAG], revalidate: PUBLIC_CACHE_SECONDS },
);

/** Published posts as any visitor sees them, newest first. Never throws, so a database problem can't take the home page down. */
export const getPublishedPosts = cache(async (limit?: number): Promise<Post[]> => {
  try {
    return (await loadPublished(limit ?? null)).map(brandPost);
  } catch (err) {
    console.error("getPublishedPosts failed", err);
    return [];
  }
});

/** One post for the current viewer. Row-level security hides drafts from everyone but admins, who get a preview. */
export const getPostBySlug = cache(async (slug: string): Promise<PostWithCourse | null> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("posts")
    .select("*, courses(slug, title, summary, status)")
    .eq("slug", slug)
    .maybeSingle<PostWithCourse>();
  if (!data) return null;
  const post = brandPost(data);
  return { ...post, courses: data.courses ? brandFields(data.courses, ["title", "summary"]) : null };
});
