import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { StatusLabel } from "@/components/ui";
import type { Post } from "@/lib/types";
import { PostForm } from "../post-form";
import { updatePost } from "../actions";

export const metadata: Metadata = { title: "Edit post" };

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();
  const { data: post } = await supabase.from("posts").select("*").eq("id", id).maybeSingle<Post>();
  if (!post) notFound();
  const [{ data: courses }, { data: topics }] = await Promise.all([
    supabase.from("courses").select("id, title").or(`status.eq.published${post.course_id ? `,id.eq.${post.course_id}` : ""}`).order("position"),
    supabase.from("posts").select("topic").neq("topic", ""),
  ]);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <nav aria-label="Breadcrumb" className="truncate text-small text-muted">
          <Link href="/admin/blog" className="hover:text-ink">Blog</Link> / {post.title}
        </nav>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="min-w-0 text-[24px] leading-8 font-semibold tracking-[-0.01em] break-words sm:text-[28px] sm:leading-9">{post.title}</h1>
          <StatusLabel status={post.status} />
        </div>
      </div>
      <PostForm
        key={post.id}
        action={updatePost.bind(null, post.id)}
        post={post}
        courses={courses ?? []}
        topics={[...new Set((topics ?? []).map((t) => t.topic as string))].sort()}
      />
    </div>
  );
}
