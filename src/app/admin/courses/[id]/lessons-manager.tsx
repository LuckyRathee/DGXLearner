"use client";

import { useActionState, useState, useTransition } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, GripVertical, Trash2 } from "lucide-react";
import { Button, Field, FormMessage, Input, Textarea, cx } from "@/components/ui";
import { formatDuration, isPlaylist, parseYouTubeId, youTubeThumbnail, youTubeWatchUrl } from "@/lib/youtube";
import type { ActionState } from "@/lib/types";
import { addLesson, deleteLesson, reorderLessons, togglePreview, updateLesson } from "../actions";

export interface AdminLesson {
  id: string;
  title: string;
  description: string;
  duration_seconds: number | null;
  is_preview: boolean;
  video_id: string | null;
}

function LessonFields({ lesson, fe }: { lesson?: AdminLesson; fe: Record<string, string> }) {
  const [url, setUrl] = useState(lesson?.video_id ? youTubeWatchUrl(lesson.video_id) : "");
  const id = parseYouTubeId(url);
  const thumb = id ? youTubeThumbnail(id) : null;
  const prefix = lesson?.id ?? "new";
  return (
    <div className="flex flex-wrap gap-5">
      <div className="flex min-w-0 flex-[999_1_300px] flex-col gap-4">
        <Field label="YouTube link" hint="a video or a playlist" htmlFor={`${prefix}-url`} error={fe.url}>
          <Input id={`${prefix}-url`} name="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://youtu.be/…" className="font-mono text-[13px]" required />
        </Field>
        {url && !fe.url ? (
          id ? (
            <p className="-mt-2 flex items-center gap-1.5 text-small text-success"><Check className="size-3.5" strokeWidth={2} aria-hidden="true" />{isPlaylist(id) ? `Playlist ${id.slice(5)}` : `Video ID ${id}`}</p>
          ) : (
            <p className="-mt-2 text-small text-danger">That doesn&apos;t look like a YouTube video or playlist link.</p>
          )
        ) : null}
        <Field label="Lesson title" htmlFor={`${prefix}-title`} error={fe.title}>
          <Input id={`${prefix}-title`} name="title" defaultValue={lesson?.title} maxLength={140} required />
        </Field>
        <div className="flex flex-wrap gap-4">
          <Field label="Duration" htmlFor={`${prefix}-duration`} hint="mm:ss" error={fe.duration}>
            <Input id={`${prefix}-duration`} name="duration" defaultValue={lesson?.duration_seconds != null ? formatDuration(lesson.duration_seconds) : ""} placeholder="12:30" className="w-28 font-mono" />
          </Field>
          <label className="flex min-h-10 items-center gap-2 text-small sm:mt-7">
            <input type="checkbox" name="is_preview" defaultChecked={lesson?.is_preview} className="size-4 accent-[#d9480f]" />
            Free preview (anyone signed in can watch)
          </label>
        </div>
        <Field label="Description" htmlFor={`${prefix}-description`} hint="optional">
          <Textarea id={`${prefix}-description`} name="description" rows={2} defaultValue={lesson?.description} />
        </Field>
      </div>
      <div className="flex w-full flex-col gap-1.5 sm:max-w-[280px] sm:flex-[1_1_220px]">
        <span className="text-small font-medium">Preview</span>
        <div className="flex aspect-video items-center justify-center overflow-hidden rounded-[4px] bg-theater-2">
          {thumb ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={thumb} alt="Video thumbnail" className="size-full object-cover" />
          ) : id ? (
            <span className="label-mono text-faint">Playlist</span>
          ) : (
            <span className="text-small text-faint">Paste a link</span>
          )}
        </div>
      </div>
    </div>
  );
}

function AddLesson({ courseId }: { courseId: string }) {
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [state, action, pending] = useActionState(addLesson.bind(null, courseId), null as ActionState);
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state?.ok) setFormKey((k) => k + 1);
  }

  if (!open)
    return (
      <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(true)}>+ Add lesson</Button>
    );
  return (
    <form key={formKey} action={action} className="flex flex-col gap-4 rounded-[8px] border border-line bg-surface p-4 sm:p-5">
      <span className="label-mono font-medium">Add lesson</span>
      <LessonFields fe={state?.ok ? {} : state?.fieldErrors ?? {}} />
      <div className="flex items-center justify-end gap-3">
        <FormMessage state={state} />
        <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(false)}>Close</Button>
        <Button type="submit" size="sm" disabled={pending}>{pending ? "Adding…" : "Add lesson"}</Button>
      </div>
    </form>
  );
}

function Row({ lesson, n, courseId }: { lesson: AdminLesson; n: number; courseId: string }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: lesson.id });
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();
  const [state, action, saving] = useActionState(updateLesson.bind(null, lesson.id, courseId), null as ActionState);
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state?.ok) setEditing(false);
  }

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cx("border-b border-line bg-surface last:border-b-0", isDragging && "relative z-10 shadow-[0_8px_24px_rgba(0,0,0,0.08)]")}
    >
      {/* Phones: title on the first line, controls on the second. From 768px: one line. */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-2 py-2 text-[14px] sm:px-3 md:flex-nowrap">
        <button
          type="button"
          aria-label={`Drag to reorder ${lesson.title}`}
          className="flex size-10 shrink-0 cursor-grab touch-none items-center justify-center rounded-[6px] text-faint hover:bg-sunken md:size-8"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4" strokeWidth={1.5} aria-hidden="true" />
        </button>
        <span className="label-mono num w-6 shrink-0 text-muted">{String(n).padStart(2, "0")}</span>
        <span className="min-w-0 flex-1 font-medium max-md:basis-[calc(100%-5.5rem)] md:truncate">{lesson.title}</span>
        <div className="flex items-center gap-1 max-md:w-full max-md:justify-end max-md:pl-[5.25rem] md:gap-2">
          {!lesson.video_id ? <span className="label-mono mr-auto text-[11px] text-danger md:mr-0">No video</span> : null}
          <label className="flex h-10 cursor-pointer items-center gap-2 rounded-[6px] px-2 text-small text-muted hover:bg-sunken md:h-8">
            <input
              type="checkbox"
              defaultChecked={lesson.is_preview}
              onChange={(e) => start(() => togglePreview(lesson.id, courseId, e.target.checked))}
              className="size-4 accent-[#d9480f] md:size-3.5"
            />
            Preview
          </label>
          <span className="label-mono num w-12 text-right text-muted md:w-14">{formatDuration(lesson.duration_seconds)}</span>
          <Button type="button" variant="ghost" size="sm" className="px-3 text-small md:h-8 md:px-2.5" onClick={() => setEditing((e) => !e)}>
            {editing ? "Close" : "Edit"}
          </Button>
          {confirming ? (
            <span className="flex items-center gap-1">
              <Button type="button" variant="danger" size="sm" className="px-3 text-small md:h-8 md:px-2.5" disabled={pending} onClick={() => start(async () => { await deleteLesson(lesson.id, courseId); })}>
                Delete
              </Button>
              <Button type="button" variant="ghost" size="sm" className="px-2 text-small md:h-8" onClick={() => setConfirming(false)}>Cancel</Button>
            </span>
          ) : (
            <button type="button" aria-label={`Delete ${lesson.title}`} onClick={() => setConfirming(true)} className="flex size-10 items-center justify-center rounded-[6px] text-faint hover:bg-danger-soft hover:text-danger md:size-8">
              <Trash2 className="size-4" strokeWidth={1.5} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      {editing ? (
        <form action={action} className="flex flex-col gap-4 border-t border-line bg-paper/50 p-4 sm:p-5">
          <LessonFields lesson={lesson} fe={state?.fieldErrors ?? {}} />
          <div className="flex items-center justify-end gap-3">
            <FormMessage state={state?.ok ? null : state} />
            <Button type="submit" size="sm" disabled={saving}>{saving ? "Saving…" : "Save lesson"}</Button>
          </div>
        </form>
      ) : null}
    </li>
  );
}

export function LessonsManager({ courseId, lessons }: { courseId: string; lessons: AdminLesson[] }) {
  const [items, setItems] = useState(lessons);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  const [prevLessons, setPrevLessons] = useState(lessons);
  if (lessons !== prevLessons) {
    setPrevLessons(lessons);
    setItems(lessons);
  }
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  function onDragEnd(e: DragEndEvent) {
    if (!e.over || e.active.id === e.over.id) return;
    const from = items.findIndex((l) => l.id === e.active.id);
    const to = items.findIndex((l) => l.id === e.over!.id);
    const next = arrayMove(items, from, to);
    setItems(next);
    start(async () => {
      const res = await reorderLessons(courseId, next.map((l) => l.id));
      setError(res.error ?? null);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {items.length ? (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={items.map((l) => l.id)} strategy={verticalListSortingStrategy}>
            <ol className="overflow-hidden rounded-[8px] border border-line">
              {items.map((l, i) => (
                <Row key={l.id} lesson={l} n={i + 1} courseId={courseId} />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
      ) : (
        <p className="text-small text-muted">No lessons yet. Add the first one below.</p>
      )}
      {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
      <div><AddLesson courseId={courseId} /></div>
    </div>
  );
}
