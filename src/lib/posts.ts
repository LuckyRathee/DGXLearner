import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import type { Post } from "@/lib/types";

export type PostWithCourse = Post & { courses: { slug: string; title: string; summary: string; status: string } | null };

/** Published posts as any visitor sees them, newest first. Never throws, so a database problem can't take the home page down. */
export const getPublishedPosts = cache(async (limit?: number): Promise<Post[]> => {
  try {
    let q = createPublicClient()
      .from("posts")
      .select("*")
      .eq("status", "published")
      .order("published_at", { ascending: false });
    if (limit) q = q.limit(limit);
    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []) as Post[];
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
