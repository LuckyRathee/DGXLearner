import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { EmptyState, LinkButton, PageHeader, StatusLabel, cx } from "@/components/ui";
import { postDate } from "@/lib/post-text";
import type { Post } from "@/lib/types";

export const metadata: Metadata = { title: "Blog" };

const th = "border-b border-line bg-paper px-4 py-3 text-left font-medium";
const td = "border-b border-line px-4 py-3";
const tabs = ["all", "published", "draft"] as const;

export default async function AdminBlogPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  await requireAdmin();
  const { show = "all" } = await searchParams;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("posts")
    .select("id, slug, title, topic, status, published_at, updated_at")
    .order("updated_at", { ascending: false });
  const posts = (data ?? []) as Pick<Post, "id" | "slug" | "title" | "topic" | "status" | "published_at" | "updated_at">[];
  const shown = show === "all" ? posts : posts.filter((p) => p.status === show);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Blog"
        description="Articles on the public blog. The newest three also show on the home page."
        actions={<LinkButton href="/admin/blog/new" size="sm">+ New post</LinkButton>}
      />
      <nav aria-label="Filter" className="scrollbar-none flex gap-6 overflow-x-auto border-b border-line text-[14px]">
        {tabs.map((t) => (
          <Link
            key={t}
            href={t === "all" ? "/admin/blog" : `/admin/blog?show=${t}`}
            aria-current={show === t ? "page" : undefined}
            className={cx("-mb-px border-b-2 pt-1 pb-2.5 whitespace-nowrap", show === t ? "border-accent font-medium" : "border-transparent text-muted hover:text-ink")}
          >
            {t === "all" ? "All" : t === "published" ? "Published" : "Drafts"}
          </Link>
        ))}
      </nav>
      {error ? (
        <p role="alert" className="text-danger">Couldn&apos;t load the posts. Refresh the page to try again.</p>
      ) : posts.length === 0 ? (
        <EmptyState
          title="Write your first post"
          body="Answer a question your learners ask. Posts help people find your courses through search and AI assistants."
          action={<LinkButton href="/admin/blog/new" size="sm">New post</LinkButton>}
        />
      ) : shown.length === 0 ? (
        <p className="text-muted">{show === "published" ? "No published posts." : "No drafts."}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="rtable w-full border-separate border-spacing-0 overflow-clip rounded-[8px] border border-line bg-surface text-small md:min-w-[720px]">
            <thead>
              <tr className="label-mono text-[11px] text-muted">
                <th scope="col" style={{ width: "46%" }} className={th}>Post</th>
                <th scope="col" style={{ width: "16%" }} className={th}>Topic</th>
                <th scope="col" style={{ width: "13%" }} className={th}>Status</th>
                <th scope="col" style={{ width: "25%" }} className={th}>Date</th>
              </tr>
            </thead>
            <tbody className="num">
              {shown.map((p) => (
                <tr key={p.id} className="hover:bg-paper/70">
                  <th scope="row" className={cx("rt-main text-left font-normal", td)}>
                    <Link href={`/admin/blog/${p.id}`} className="flex flex-col">
                      <span className="text-[14px] font-medium hover:text-accent-text">{p.title}</span>
                      <span className="font-mono text-[12px] break-all text-muted">/blog/{p.slug}</span>
                    </Link>
                  </th>
                  <td data-label="Topic" className={cx("text-muted", td)}>{p.topic || "None"}</td>
                  <td data-label="Status" className={td}><StatusLabel status={p.status} /></td>
                  <td data-label="Date" className={cx("text-muted", td)}>
                    {p.status === "published" && p.published_at ? `Published ${postDate(p.published_at)}` : `Edited ${postDate(p.updated_at)}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
