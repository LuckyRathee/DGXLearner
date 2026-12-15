import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui";
import { PostForm } from "../post-form";
import { createPost } from "../actions";

export const metadata: Metadata = { title: "New post" };

export default async function NewPostPage() {
  await requireAdmin();
  const supabase = await createClient();
  const [{ data: courses }, { data: topics }] = await Promise.all([
    supabase.from("courses").select("id, title").eq("status", "published").order("position"),
    supabase.from("posts").select("topic").neq("topic", ""),
  ]);
  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/blog" className="text-small text-muted hover:text-ink">← Blog</Link>
      <PageHeader title="New post" />
      <PostForm action={createPost} courses={courses ?? []} topics={[...new Set((topics ?? []).map((t) => t.topic as string))].sort()} />
    </div>
  );
}
