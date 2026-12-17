import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { PUBLIC_CACHE_SECONDS, PUBLIC_POSTS_TAG } from "@/lib/public-cache";
import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import type { Post } from "@/lib/types";

export type PostWithCourse = Post & { courses: { slug: string; title: string; summary: string; status: string } | null };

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
    return await loadPublished(limit ?? null);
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
  return data;
});
