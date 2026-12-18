"use server";

import { revalidatePath, updateTag } from "next/cache";
import { PUBLIC_POSTS_TAG } from "@/lib/public-cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { slugify } from "@/lib/slug";
import { createClient } from "@/lib/supabase/server";
import type { ActionState, PostStatus } from "@/lib/types";

const faqsSchema = z.array(z.object({ q: z.string().trim().max(200), a: z.string().trim().max(1000) })).max(12);

const postSchema = z.object({
  title: z.string().trim().min(1, "Give the post a title.").max(140, "Keep the title under 140 characters."),
  slug: z.string().trim().max(120),
  excerpt: z.string().trim().max(160, "Keep the summary under 160 characters."),
  body: z.string().trim().max(60000, "This post is too long. Keep it under 60,000 characters."),
  topic: z.string().trim().max(40, "Keep the topic under 40 characters."),
  author_name: z.string().trim().max(80, "Keep the name under 80 characters."),
  cover_url: z.url({ protocol: /^https$/, error: "Enter a full image URL, starting with https://" }).or(z.literal("")),
  cover_alt: z.string().trim().max(200, "Keep the image description under 200 characters."),
  course_id: z.uuid().or(z.literal("")),
});

function readPost(form: FormData, status: PostStatus) {
  const text = (k: string) => String(form.get(k) ?? "").replace(/\r\n/g, "\n").trim();
  const fe: Record<string, string> = {};
  const parsed = postSchema.safeParse(Object.fromEntries(Object.keys(postSchema.shape).map((k) => [k, text(k)])));
  if (!parsed.success) for (const issue of parsed.error.issues) fe[String(issue.path[0])] ??= issue.message;

  const takeaways = text("takeaways").split("\n").map((l) => l.replace(/^[-*•]\s+/, "").trim()).filter(Boolean);
  if (takeaways.length > 8) fe.takeaways = "Use at most 8 takeaways.";
  else if (takeaways.some((t) => t.length > 240)) fe.takeaways = "Keep each takeaway under 240 characters.";

  let faqs: z.infer<typeof faqsSchema> = [];
  try {
    faqs = faqsSchema.parse(JSON.parse(text("faqs") || "[]")).filter((f) => f.q || f.a);
    if (faqs.some((f) => !f.q || !f.a)) fe.faqs = "Give every question an answer, or remove the empty row.";
  } catch {
    fe.faqs = "Use at most 12 questions, with answers under 1,000 characters.";
  }

  const slug = slugify(text("slug") || text("title"));
  if (!slug && !fe.title) fe.slug = "Use letters or numbers in the URL.";
  if (status === "published") {
    if (!text("excerpt")) fe.excerpt ??= "Add a summary before publishing. Search results show it.";
    if (!text("body")) fe.body ??= "Write the post before publishing.";
  }

  if (!parsed.success || Object.keys(fe).length) return { error: "Check the highlighted fields.", fieldErrors: fe } as const;
  const d = parsed.data;
  return {
    data: {
      ...d,
      slug,
      author_name: d.author_name || "DGXai team",
      cover_url: d.cover_url || null,
      course_id: d.course_id || null,
      takeaways,
      faqs,
      status,
    },
  } as const;
}

/** Everything public that lists posts. */
function revalidateBlog(...slugs: Array<string | null | undefined>) {
  updateTag(PUBLIC_POSTS_TAG);
  for (const path of ["/admin/blog", "/blog", "/", "/sitemap.xml", "/llms.txt", "/blog/feed.xml"]) revalidatePath(path);
  for (const slug of new Set(slugs)) if (slug) revalidatePath(`/blog/${slug}`, "layout");
}

function saveError(code: string | undefined): ActionState {
  if (code === "23505") return { error: "That URL is already used by another post.", fieldErrors: { slug: "Already taken." } };
  return { error: "Couldn't save the post. Your text is still here, so try again." };
}

export async function createPost(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = readPost(form, form.get("intent") === "publish" ? "published" : "draft");
  if ("error" in r) return { error: r.error, fieldErrors: r.fieldErrors };
  const supabase = await createClient();
  const { data, error } = await supabase.from("posts").insert(r.data).select("id").single();
  if (error) return saveError(error.code);
  revalidateBlog(r.data.slug);
  redirect(`/admin/blog/${data.id}`);
}

export async function updatePost(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();
  const { data: before } = await supabase.from("posts").select("slug, status").eq("id", id).maybeSingle<{ slug: string; status: PostStatus }>();
  if (!before) return { error: "This post no longer exists." };

  const intent = form.get("intent");
  const status: PostStatus = intent === "publish" ? "published" : intent === "unpublish" ? "draft" : before.status;
  const r = readPost(form, status);
  if ("error" in r) return { error: r.error, fieldErrors: r.fieldErrors };
  const { data, error } = await supabase.from("posts").update(r.data).eq("id", id).select("id");
  if (error || !data.length) return saveError(error?.code);
  revalidateBlog(before.slug, r.data.slug);
  revalidatePath(`/admin/blog/${id}`);
  const live = status === "published";
  if (status === before.status) return { ok: true, message: live ? "Saved. The live post is updated." : "Draft saved" };
  return { ok: true, message: live ? "Published. It's live on the blog." : "Unpublished. Only admins can see it now." };
}

export async function deletePost(id: string): Promise<{ error: string } | void> {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.from("posts").delete().eq("id", id).select("slug");
  if (error) return { error: "Couldn't delete the post. Try again." };
  revalidateBlog(data[0]?.slug);
  redirect("/admin/blog");
}
