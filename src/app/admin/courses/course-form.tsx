"use client";

import { useActionState, useState } from "react";
import { Button, Field, FormMessage, Input, Textarea } from "@/components/ui";
import { paiseToRupeesInput } from "@/lib/money";
import type { ActionState, Course } from "@/lib/types";

type Action = (prev: ActionState, form: FormData) => Promise<ActionState>;

export function CourseForm({ action, course, submitLabel }: { action: Action; course?: Course; submitLabel: string }) {
  const [state, formAction, pending] = useActionState(action, null);
  const [summary, setSummary] = useState(course?.summary ?? "");
  const fe = state?.fieldErrors ?? {};

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <Field label="Title" htmlFor="title" error={fe.title}>
        <Input id="title" name="title" required maxLength={140} defaultValue={course?.title} />
      </Field>
      <Field label="URL" htmlFor="slug" hint={course ? undefined : "leave empty to generate from the title"} error={fe.slug}>
        <div className="flex overflow-hidden rounded-[6px] border border-line-strong bg-surface focus-within:outline-2 focus-within:outline-accent">
          <span className="py-2.5 pl-3 font-mono text-[13px] leading-5 text-muted">/courses/</span>
          <input id="slug" name="slug" defaultValue={course?.slug} className="min-w-0 flex-1 bg-transparent py-2.5 pr-3 font-mono text-[13px] leading-5 outline-none" />
        </div>
      </Field>
      <Field label="Price (₹)" htmlFor="price" hint="0 makes it free" error={fe.price}>
        <Input id="price" name="price" inputMode="decimal" required defaultValue={course ? paiseToRupeesInput(course.price) : ""} placeholder="1499" className="max-w-[200px] font-mono" />
      </Field>
      <Field label="Subject" htmlFor="subject" hint="the area of tech · learners can browse by it" error={fe.subject}>
        <Input id="subject" name="subject" maxLength={40} list="subjects" defaultValue={course?.subject} placeholder="AI engineering" className="max-w-[320px]" />
        <datalist id="subjects">
          {["AI engineering", "Web development", "Mobile development", "Cloud and DevOps", "Data", "Cybersecurity", "Design", "Product"].map((s) => <option key={s} value={s} />)}
        </datalist>
      </Field>
      <Field label="Summary" htmlFor="summary" hint={`shown on cards · ${summary.length}/160`} error={fe.summary}>
        <Input id="summary" name="summary" maxLength={160} value={summary} onChange={(e) => setSummary(e.target.value)} />
      </Field>
      <Field label="Description" htmlFor="description" error={fe.description}>
        <Textarea id="description" name="description" rows={5} defaultValue={course?.description} />
      </Field>
      <Field label="Cover image URL" htmlFor="thumbnail_url" hint="optional · leave empty for a generated cover" error={fe.thumbnail_url}>
        <Input id="thumbnail_url" name="thumbnail_url" type="url" defaultValue={course?.thumbnail_url ?? ""} placeholder="https://" />
      </Field>
      <div className="flex items-center gap-4">
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : submitLabel}</Button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
