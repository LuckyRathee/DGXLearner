"use client";

import { useActionState, useState } from "react";
import { Button, Field, FormMessage, Input, Select, Textarea } from "@/components/ui";
import { formatAmount, paiseToRupeesInput, rupeesToPaise } from "@/lib/money";
import type { ActionState, Coupon } from "@/lib/types";

type Action = (prev: ActionState, form: FormData) => Promise<ActionState>;
type CourseOption = { id: string; title: string; price: number };

/** ISO → value for <input type="datetime-local"> in India time. */
function toLocal(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(new Date(iso).getTime() + 330 * 60_000);
  return d.toISOString().slice(0, 16);
}

export function CouponForm({
  action,
  coupon,
  selectedCourseIds = [],
  courses,
  submitLabel,
}: {
  action: Action;
  coupon?: Coupon;
  selectedCourseIds?: string[];
  courses: CourseOption[];
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const [type, setType] = useState<"percent" | "fixed">(coupon?.discount_type ?? "percent");
  const [value, setValue] = useState(
    coupon ? (coupon.discount_type === "percent" ? String(coupon.discount_value) : paiseToRupeesInput(coupon.discount_value)) : "",
  );
  const [scope, setScope] = useState<"all" | "selected">(coupon?.applies_to ?? "all");
  const [picked, setPicked] = useState<string[]>(selectedCourseIds);
  const fe = state?.fieldErrors ?? {};

  // Live preview on the first relevant course.
  const sample = (scope === "selected" ? courses.find((c) => picked.includes(c.id)) : courses.find((c) => c.price > 0)) ?? null;
  let preview: string | null = null;
  if (sample && value) {
    const off = type === "percent" ? Math.round((sample.price * Number(value)) / 100) : rupeesToPaise(value) ?? 0;
    const total = Math.max(0, sample.price - Math.min(off, sample.price));
    if (!Number.isNaN(total)) preview = `${formatAmount(sample.price)} → ${formatAmount(total)} on “${sample.title}”`;
  }

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <Field label="Code" htmlFor="code" hint="letters and numbers, not case-sensitive" error={fe.code}>
        <Input id="code" name="code" required defaultValue={coupon?.code} placeholder="LAUNCH30" className="max-w-[280px] font-mono uppercase" />
      </Field>

      <div className="flex flex-wrap gap-4">
        <Field label="Discount type" htmlFor="discount_type">
          <Select id="discount_type" name="discount_type" value={type} onChange={(e) => setType(e.target.value as "percent" | "fixed")} className="w-44">
            <option value="percent">Percent off</option>
            <option value="fixed">Fixed amount (₹)</option>
          </Select>
        </Field>
        <Field label={type === "percent" ? "Percent" : "Amount (₹)"} htmlFor="discount_value" error={fe.discount_value}>
          <Input id="discount_value" name="discount_value" inputMode="decimal" required value={value} onChange={(e) => setValue(e.target.value)} placeholder={type === "percent" ? "30" : "500"} className="w-36 font-mono" />
        </Field>
      </div>
      {preview ? <p className="-mt-2 num text-small text-accent-text">{preview}</p> : null}

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-small font-medium">Applies to</legend>
        <label className="flex items-center gap-2 text-[14px]">
          <input type="radio" name="applies_to" value="all" checked={scope === "all"} onChange={() => setScope("all")} className="accent-[#d9480f]" /> All courses
        </label>
        <label className="flex items-center gap-2 text-[14px]">
          <input type="radio" name="applies_to" value="selected" checked={scope === "selected"} onChange={() => setScope("selected")} className="accent-[#d9480f]" /> Selected courses
        </label>
        {scope === "selected" ? (
          <div className="ml-6 flex flex-col gap-1.5 rounded-[6px] border border-line bg-surface p-3">
            {courses.length ? (
              courses.map((c) => (
                <label key={c.id} className="flex items-center gap-2 text-[14px]">
                  <input
                    type="checkbox"
                    name="course_ids"
                    value={c.id}
                    checked={picked.includes(c.id)}
                    onChange={(e) => setPicked((p) => (e.target.checked ? [...p, c.id] : p.filter((x) => x !== c.id)))}
                    className="accent-[#d9480f]"
                  />
                  {c.title} <span className="num font-mono text-small text-muted">{formatAmount(c.price)}</span>
                </label>
              ))
            ) : (
              <span className="text-small text-muted">No courses yet.</span>
            )}
            {fe.course_ids ? <p className="text-small text-danger">{fe.course_ids}</p> : null}
          </div>
        ) : null}
      </fieldset>

      <div className="flex flex-wrap gap-4">
        <Field label="Total uses" htmlFor="max_redemptions" hint="empty = unlimited" error={fe.max_redemptions}>
          <Input id="max_redemptions" name="max_redemptions" inputMode="numeric" defaultValue={coupon?.max_redemptions ?? ""} className="w-36 font-mono" />
        </Field>
        <Field label="Uses per person" htmlFor="per_user_limit" error={fe.per_user_limit}>
          <Input id="per_user_limit" name="per_user_limit" inputMode="numeric" defaultValue={coupon?.per_user_limit ?? 1} className="w-36 font-mono" />
        </Field>
      </div>

      <div className="flex flex-wrap gap-4">
        <Field label="Starts" htmlFor="starts_at" hint="India time · empty = now">
          <Input id="starts_at" name="starts_at" type="datetime-local" defaultValue={toLocal(coupon?.starts_at)} className="w-60" />
        </Field>
        <Field label="Ends" htmlFor="expires_at" hint="empty = never" error={fe.expires_at}>
          <Input id="expires_at" name="expires_at" type="datetime-local" defaultValue={toLocal(coupon?.expires_at)} className="w-60" />
        </Field>
      </div>

      <Field label="Internal note" htmlFor="note" hint="only admins see this">
        <Textarea id="note" name="note" rows={2} maxLength={200} defaultValue={coupon?.note} placeholder="Webinar attendees, January" />
      </Field>

      <label className="flex items-center gap-2 text-[14px]">
        <input type="checkbox" name="is_active" defaultChecked={coupon?.is_active ?? true} className="size-4 accent-[#d9480f]" />
        Active (uncheck to pause)
      </label>

      <div className="flex items-center gap-4">
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : submitLabel}</Button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
