"use client";

import { useState, useTransition } from "react";
import { Button, Input } from "@/components/ui";
import type { CourseStatus } from "@/lib/types";
import { deleteCourse, setCourseStatus } from "../actions";

export function PublishSwitch({ id, status }: { id: string; status: CourseStatus }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const on = status === "published";
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <span id="pub-label" className="text-[14px] font-medium">Visible to learners</span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby="pub-label"
          disabled={pending || status === "archived"}
          onClick={() =>
            start(async () => {
              const res = await setCourseStatus(id, on ? "draft" : "published");
              setError(res.error ?? null);
            })
          }
          className={`flex h-6 w-10 items-center rounded-full p-0.5 transition-colors disabled:opacity-50 ${on ? "justify-end bg-accent" : "justify-start bg-line-strong"}`}
        >
          <span className="size-5 rounded-full bg-white" />
        </button>
      </div>
      {status === "archived" ? <p className="text-small text-muted">Archived. Restore it below to publish again.</p> : null}
      {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
    </div>
  );
}

export function DangerZone({ id, title, status, buyers, lessonCount }: { id: string; title: string; status: CourseStatus; buyers: number; lessonCount: number }) {
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const archived = status === "archived";

  return (
    <section aria-labelledby="dz" className="flex flex-col gap-3 border-t border-line pt-6">
      <h2 id="dz" className="text-heading font-semibold">Danger zone</h2>
      <div className="flex flex-col rounded-[8px] border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
          <div className="flex flex-col">
            <span className="text-[14px] font-medium">{archived ? "Restore course" : "Archive course"}</span>
            <span className="text-small text-muted">
              {archived ? "Puts it back as a draft so you can publish it again." : "Removes it from the catalog and stops sales. Buyers keep access and progress."}
            </span>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={pending}
            onClick={() => start(async () => { const r = await setCourseStatus(id, archived ? "draft" : "archived"); setError(r.error ?? null); })}
          >
            {archived ? "Restore" : "Archive"}
          </Button>
        </div>
        <div className="flex flex-col gap-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col">
              <span className="text-[14px] font-medium">Delete course</span>
              <span className="text-small text-muted">
                {buyers > 0
                  ? `${buyers} ${buyers === 1 ? "person has" : "people have"} paid for this course, so it can only be archived.`
                  : `Permanently removes the course, its ${lessonCount} lessons and all progress.`}
              </span>
            </div>
            {!confirming ? (
              <Button type="button" variant="danger" size="sm" disabled={buyers > 0} onClick={() => setConfirming(true)}>Delete…</Button>
            ) : null}
          </div>
          {confirming ? (
            <div role="dialog" aria-labelledby="del-title" className="flex flex-col gap-3 rounded-[6px] border border-[#e7b8be] bg-danger-soft p-4">
              <p id="del-title" className="text-[14px] font-medium">Delete “{title}”? This can&apos;t be undone.</p>
              <label htmlFor="confirm-title" className="text-small">Type the course title to confirm</label>
              <Input id="confirm-title" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={title} autoComplete="off" />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={() => { setConfirming(false); setTyped(""); }}>Cancel</Button>
                <Button
                  type="button"
                  size="sm"
                  className="bg-danger hover:bg-[#8a1622]"
                  disabled={pending || typed.trim() !== title}
                  onClick={() => start(async () => { const r = await deleteCourse(id, typed); if (r?.error) setError(r.error); })}
                >
                  Delete course
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
      {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
    </section>
  );
}
