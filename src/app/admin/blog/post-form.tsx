"use client";

import { startTransition, useActionState, useEffect, useState, useTransition } from "react";
import { Plus, X } from "lucide-react";
import { Button, Field, FormMessage, Input, Select, Textarea, buttonClass } from "@/components/ui";
import { slugify } from "@/lib/slug";
import type { ActionState, Post, PostFaq } from "@/lib/types";
import { deletePost } from "./actions";
import { BodyEditor } from "./body-editor";

type Action = (prev: ActionState, form: FormData) => Promise<ActionState>;

const panel = "flex flex-col gap-3 rounded-[8px] border border-line bg-surface p-4";

export function PostForm({
  action,
  post,
  courses,
  topics,
}: {
  action: Action;
  post?: Post;
  courses: Array<{ id: string; title: string }>;
  topics: string[];
}) {
  const [dirty, setDirty] = useState(false);
  const [state, run, pending] = useActionState<ActionState, FormData>(async (prev, form) => {
    const next = await action(prev, form);
    if (next?.ok) setDirty(false);
    return next;
  }, null);
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [body, setBody] = useState(post?.body ?? "");
  const [faqs, setFaqs] = useState<PostFaq[]>(post?.faqs ?? []);
  const fe = state?.fieldErrors ?? {};
  const live = post?.status === "published";

  const edited = () => setDirty(true);
  const editFaqs = (next: PostFaq[]) => {
    setFaqs(next);
    edited();
  };

  // Closing the tab with unsaved text asks first.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  return (
    <form
      // Sent by hand instead of action={}: React clears a form after its action, which would lose the text when a save fails.
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => run(form));
      }}
      onChange={edited}
      className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10 2xl:grid-cols-[minmax(0,1fr)_360px]"
    >
      <div className="flex min-w-0 flex-col gap-5">
        <Field label="Title" htmlFor="title" hint="say what the post answers" error={fe.title}>
          <Input id="title" name="title" required maxLength={140} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Summary" htmlFor="excerpt" hint={`shown on cards and in search results · ${excerpt.length}/160`} error={fe.excerpt}>
          <Textarea id="excerpt" name="excerpt" rows={2} maxLength={160} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} />
        </Field>
        <div className="flex flex-col gap-1.5">
          <BodyEditor
            value={body}
            invalid={!!fe.body}
            onChange={(v) => {
              setBody(v);
              edited();
            }}
          />
          {fe.body ? <p className="text-small text-danger">{fe.body}</p> : null}
        </div>
        <Field label="Key takeaways" htmlFor="takeaways" hint="optional · one per line, shown at the top of the post" error={fe.takeaways}>
          <Textarea id="takeaways" name="takeaways" rows={4} defaultValue={post?.takeaways.join("\n")} />
        </Field>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1.5 text-small font-medium">
            Questions and answers
            <span className="font-normal text-muted"> · optional · shown at the end, easy for search and AI assistants to quote</span>
          </legend>
          <input type="hidden" name="faqs" value={JSON.stringify(faqs)} />
          {faqs.map((f, i) => (
            <div key={i} className="flex gap-2 rounded-[8px] border border-line bg-surface p-3">
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Input
                  aria-label={`Question ${i + 1}`}
                  placeholder="Question"
                  maxLength={200}
                  value={f.q}
                  onChange={(e) => editFaqs(faqs.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))}
                />
                <Textarea
                  aria-label={`Answer ${i + 1}`}
                  placeholder="Answer in two or three sentences"
                  rows={3}
                  maxLength={1000}
                  value={f.a}
                  onChange={(e) => editFaqs(faqs.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))}
                />
              </div>
              <button
                type="button"
                aria-label={`Remove question ${i + 1}`}
                onClick={() => editFaqs(faqs.filter((_, j) => j !== i))}
                className="flex size-9 shrink-0 items-center justify-center rounded-[6px] text-muted hover:bg-sunken hover:text-ink"
              >
                <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          ))}
          {fe.faqs ? <p className="text-small text-danger">{fe.faqs}</p> : null}
          {faqs.length < 12 ? (
            <div>
              <Button type="button" variant="secondary" size="sm" onClick={() => editFaqs([...faqs, { q: "", a: "" }])}>
                <Plus className="size-4" strokeWidth={1.75} aria-hidden="true" /> Add a question
              </Button>
            </div>
          ) : null}
        </fieldset>
      </div>

      <aside className="flex min-w-0 flex-col gap-4">
        <section aria-label="Publishing" className={panel}>
          <p className="text-small text-muted">
            {live ? "This post is live. Saving updates it straight away." : "Drafts are only visible to admins."}
          </p>
          <div className="flex flex-col gap-2">
            {live ? (
              <>
                <Button type="submit" name="intent" value="save" disabled={pending}>{pending ? "Saving…" : "Save changes"}</Button>
                <Button type="submit" name="intent" value="unpublish" variant="secondary" size="sm" disabled={pending}>Unpublish</Button>
              </>
            ) : (
              <>
                {/* First in the form, so pressing Enter in a field saves a draft and never publishes. */}
                <Button type="submit" name="intent" value="save" variant="secondary" disabled={pending}>{pending ? "Saving…" : "Save draft"}</Button>
                <Button type="submit" name="intent" value="publish" disabled={pending}>Publish</Button>
              </>
            )}
            {post ? (
              <a href={`/blog/${post.slug}`} target="_blank" rel="noopener" className={buttonClass("ghost", "sm")}>
                {live ? "View post ↗" : "Preview saved draft ↗"}
              </a>
            ) : null}
          </div>
          {dirty && !pending ? <p className="text-small text-muted">You have unsaved changes.</p> : null}
          {!dirty || state?.error ? <FormMessage state={state} /> : null}
        </section>

        <section aria-label="Details" className={panel}>
          <Field label="URL" htmlFor="slug" hint={live ? "changing it breaks existing links" : "leave empty to use the title"} error={fe.slug}>
            <div className="flex overflow-hidden rounded-[6px] border border-line-strong bg-surface focus-within:outline-2 focus-within:outline-accent">
              <span className="py-2.5 pl-3 font-mono text-[13px] leading-5 text-muted">/blog/</span>
              <input
                id="slug"
                name="slug"
                value={slug}
                maxLength={120}
                onChange={(e) => setSlug(e.target.value)}
                onBlur={() => setSlug(slugify(slug))}
                className="min-w-0 flex-1 bg-transparent py-2.5 pr-3 font-mono text-[16px] leading-5 outline-none sm:text-[13px]"
              />
            </div>
          </Field>
          <Field label="Topic" htmlFor="topic" hint="groups posts on the blog" error={fe.topic}>
            <Input id="topic" name="topic" list="topics" maxLength={40} defaultValue={post?.topic} placeholder="Careers" />
            <datalist id="topics">{topics.map((t) => <option key={t} value={t} />)}</datalist>
          </Field>
          <Field label="Author" htmlFor="author_name" hint="a real name builds trust" error={fe.author_name}>
            <Input id="author_name" name="author_name" maxLength={80} defaultValue={post?.author_name ?? "DGXai team"} />
          </Field>
          <Field label="Related course" htmlFor="course_id" hint="linked at the end">
            <Select id="course_id" name="course_id" defaultValue={post?.course_id ?? ""}>
              <option value="">None</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </Select>
          </Field>
          <Field label="Cover image URL" htmlFor="cover_url" hint="optional" error={fe.cover_url}>
            <Input id="cover_url" name="cover_url" type="url" defaultValue={post?.cover_url ?? ""} placeholder="https://" />
          </Field>
          <Field label="Image description" htmlFor="cover_alt" hint="for screen readers" error={fe.cover_alt}>
            <Input id="cover_alt" name="cover_alt" maxLength={200} defaultValue={post?.cover_alt} />
          </Field>
        </section>

        <section aria-labelledby="search-look" className={panel}>
          <h2 id="search-look" className="text-small font-medium">How it can look in search</h2>
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-[12px] text-muted">edu.dgxai.in › blog › {slug || slugify(title) || "your-post"}</span>
            <span className="text-[16px] leading-5 break-words text-[#1a0dab]">{title || "Your title"}</span>
            <span className="text-small break-words text-muted">{excerpt || "Your summary shows here."}</span>
          </div>
        </section>

        {post ? <DeletePost id={post.id} live={live} /> : null}
      </aside>
    </form>
  );
}

function DeletePost({ id, live }: { id: string; live: boolean }) {
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <section aria-label="Delete" className="flex flex-col gap-2">
      {confirm ? (
        <>
          <p className="text-small text-muted">{live ? "This removes the live page and its text for good." : "This removes the draft for good."}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              className="bg-danger hover:bg-[#8a1622]"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await deletePost(id);
                  if (r?.error) setError(r.error);
                })
              }
            >
              {pending ? "Deleting…" : "Delete permanently"}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setConfirm(false)}>Cancel</Button>
          </div>
        </>
      ) : (
        <Button type="button" variant="danger" size="sm" onClick={() => setConfirm(true)}>Delete post…</Button>
      )}
      {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
    </section>
  );
}
