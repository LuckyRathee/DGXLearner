"use client";

import Link from "next/link";
import { useActionState, useRef, useState, useTransition } from "react";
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
import { ArrowDown, ArrowUp, Check, ClipboardCheck, GripVertical, ListChecks, PlayCircle, Trash2 } from "lucide-react";
import { Button, Field, FormMessage, Input, Textarea, cx } from "@/components/ui";
import { formatDuration, formatTotalDuration, isPlaylist, parseYouTubeId, youTubeThumbnail, youTubeWatchUrl } from "@/lib/youtube";
import { readYouTubeSeconds } from "@/lib/youtube-player";
import type { ActionState, LessonKind } from "@/lib/types";
import {
  addAssessment,
  addLesson,
  addModule,
  deleteLesson,
  deleteModule,
  moveLessonToModule,
  moveModule,
  reorderLessons,
  togglePreview,
  updateLesson,
  updateModule,
} from "../actions";

export interface AdminItem {
  id: string;
  kind: LessonKind;
  is_intro: boolean;
  title: string;
  description: string;
  duration_seconds: number | null;
  is_preview: boolean;
  pass_percent: number;
  video_id: string | null;
  question_count: number;
}

export interface AdminModule {
  id: string;
  title: string;
  description: string;
  intro: AdminItem | null;
  items: AdminItem[];
}

const kindMeta: Record<LessonKind, { label: string; Icon: typeof PlayCircle }> = {
  video: { label: "Video", Icon: PlayCircle },
  quiz: { label: "Practice quiz", Icon: ListChecks },
  test: { label: "Graded test", Icon: ClipboardCheck },
};

/** Clears or closes a form after a successful submit (render-time state sync, no effect). */
function useOnSuccess(state: ActionState, onSuccess: () => void) {
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state?.ok) onSuccess();
  }
}

function LessonFields({ lesson, fe }: { lesson?: AdminItem; fe: Record<string, string> }) {
  const [url, setUrl] = useState(lesson?.video_id ? youTubeWatchUrl(lesson.video_id) : "");
  const id = parseYouTubeId(url);
  const thumb = id ? youTubeThumbnail(id) : null;
  const prefix = lesson?.id ?? "new";
  const [duration, setDuration] = useState(lesson?.duration_seconds != null ? formatDuration(lesson.duration_seconds) : "");
  const [reading, setReading] = useState(false);
  const latest = useRef(id);

  // A new link gets its length from YouTube. Only the newest link's answer counts.
  function changeUrl(value: string) {
    setUrl(value);
    const next = parseYouTubeId(value);
    if (next === latest.current) return;
    latest.current = next;
    setDuration("");
    setReading(!!next);
    if (!next) return;
    readYouTubeSeconds(next)
      .catch(() => null)
      .then((s) => {
        if (latest.current !== next) return;
        setReading(false);
        if (s) setDuration((typed) => typed || formatDuration(s));
      });
  }

  return (
    <div className="flex flex-wrap gap-5">
      <div className="flex min-w-0 flex-[999_1_300px] flex-col gap-4">
        <Field label="YouTube link" hint="a video or a playlist" htmlFor={`${prefix}-url`} error={fe.url}>
          <Input id={`${prefix}-url`} name="url" value={url} onChange={(e) => changeUrl(e.target.value)} placeholder="https://youtu.be/…" className="font-mono text-[13px]" required />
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
          <Field label="Duration" htmlFor={`${prefix}-duration`} hint={reading ? "reading from YouTube…" : "filled in from YouTube"} error={fe.duration}>
            <Input id={`${prefix}-duration`} name="duration" value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="12:30" className="w-28 font-mono" />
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


function VideoForm({ action, lesson, submitLabel, onCancel, state, pending }: {
  action: (form: FormData) => void;
  lesson?: AdminItem;
  submitLabel: string;
  onCancel?: () => void;
  state: ActionState;
  pending: boolean;
}) {
  return (
    <form action={action} className="flex flex-col gap-4 rounded-[8px] border border-line bg-surface p-4 sm:p-5">
      <LessonFields lesson={lesson} fe={state?.ok ? {} : state?.fieldErrors ?? {}} />
      <div className="flex flex-wrap items-center justify-end gap-3">
        <FormMessage state={state?.ok ? null : state} />
        {onCancel ? <Button type="button" variant="secondary" size="sm" onClick={onCancel}>Cancel</Button> : null}
        <Button type="submit" size="sm" disabled={pending}>{pending ? "Saving…" : submitLabel}</Button>
      </div>
    </form>
  );
}

function AddVideo({ courseId, moduleId, intro, onDone }: { courseId: string; moduleId: string; intro: boolean; onDone: () => void }) {
  const [state, action, pending] = useActionState(addLesson.bind(null, courseId, moduleId, intro), null as ActionState);
  useOnSuccess(state, onDone);
  return <VideoForm action={action} state={state} pending={pending} submitLabel={intro ? "Add intro video" : "Add video"} onCancel={onDone} />;
}

function EditVideo({ courseId, lesson, onDone }: { courseId: string; lesson: AdminItem; onDone: () => void }) {
  const [state, action, pending] = useActionState(updateLesson.bind(null, lesson.id, courseId), null as ActionState);
  useOnSuccess(state, onDone);
  return <VideoForm action={action} lesson={lesson} state={state} pending={pending} submitLabel="Save video" onCancel={onDone} />;
}

function AddAssessment({ courseId, moduleId, kind, onDone }: { courseId: string; moduleId: string; kind: "quiz" | "test"; onDone: () => void }) {
  const [state, action, pending] = useActionState(addAssessment.bind(null, courseId, moduleId, kind), null as ActionState);
  const fe = state?.fieldErrors ?? {};
  const p = `${moduleId}-${kind}`;
  return (
    <form action={action} className="flex flex-col gap-4 rounded-[8px] border border-line bg-surface p-4 sm:p-5">
      <p className="text-small text-muted">
        {kind === "quiz"
          ? "Practice quizzes are always open with unlimited attempts. Learners must pass them to complete the course."
          : "Graded tests open once every video before them is watched, allow 2 attempts a day, and must be passed to complete the course."}
      </p>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_140px]">
        <Field label="Title" htmlFor={`${p}-title`} error={fe.title}>
          <Input id={`${p}-title`} name="title" maxLength={140} placeholder={kind === "quiz" ? "Quiz: Foundations" : "Final test"} required />
        </Field>
        <Field label="Pass mark" htmlFor={`${p}-pass`} hint="%" error={fe.pass_percent}>
          <Input id={`${p}-pass`} name="pass_percent" type="number" min={1} max={100} defaultValue={kind === "test" ? 80 : 70} className="font-mono" required />
        </Field>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-3">
        <FormMessage state={state} />
        <Button type="button" variant="secondary" size="sm" onClick={onDone}>Cancel</Button>
        <Button type="submit" size="sm" disabled={pending}>{pending ? "Creating…" : "Create and add questions"}</Button>
      </div>
    </form>
  );
}

function DeleteButton({ label, onConfirm, pending }: { label: string; onConfirm: () => void; pending: boolean }) {
  const [confirming, setConfirming] = useState(false);
  return confirming ? (
    <span className="flex items-center gap-1">
      <Button type="button" variant="danger" size="sm" className="px-3 text-small md:h-8 md:px-2.5" disabled={pending} onClick={onConfirm}>Delete</Button>
      <Button type="button" variant="ghost" size="sm" className="px-2 text-small md:h-8" onClick={() => setConfirming(false)}>Cancel</Button>
    </span>
  ) : (
    <button type="button" aria-label={`Delete ${label}`} onClick={() => setConfirming(true)} className="flex size-10 items-center justify-center rounded-[6px] text-faint hover:bg-danger-soft hover:text-danger md:size-8">
      <Trash2 className="size-4" strokeWidth={1.5} aria-hidden="true" />
    </button>
  );
}

function ItemRow({ item, n, courseId, modules, moduleId }: { item: AdminItem; n: string; courseId: string; modules: AdminModule[]; moduleId: string }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const { Icon, label } = kindMeta[item.kind];
  const assessment = item.kind !== "video";

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cx("border-b border-line bg-surface last:border-b-0", isDragging && "relative z-10 shadow-[0_8px_24px_rgba(0,0,0,0.08)]")}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-2 py-2 text-[14px] sm:px-3 md:flex-nowrap">
        <button
          type="button"
          aria-label={`Drag to reorder ${item.title}`}
          className="flex size-10 shrink-0 cursor-grab touch-none items-center justify-center rounded-[6px] text-faint hover:bg-sunken md:size-8"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4" strokeWidth={1.5} aria-hidden="true" />
        </button>
        <span className="label-mono num w-8 shrink-0 text-muted">{n}</span>
        <Icon className={cx("size-4 shrink-0", assessment ? "text-accent-text" : "text-muted")} strokeWidth={1.75} aria-label={label} />
        <span className="min-w-0 flex-1 max-md:basis-[calc(100%-8rem)]">
          <span className="block font-medium md:truncate">{item.title}</span>
          {assessment ? (
            <span className="label-mono text-[11px] text-muted">
              {label} · pass {item.pass_percent}% · {item.question_count} {item.question_count === 1 ? "question" : "questions"}
              {item.kind === "test" ? " · 2 tries a day" : ""}
            </span>
          ) : null}
        </span>
        <div className="flex flex-wrap items-center gap-1 max-md:w-full max-md:justify-end max-md:pl-[7.5rem] md:flex-nowrap md:gap-2">
          {!assessment && !item.video_id ? <span className="label-mono mr-auto text-[11px] text-danger md:mr-0">No video</span> : null}
          {assessment && item.question_count === 0 ? <span className="label-mono mr-auto text-[11px] text-danger md:mr-0">No questions</span> : null}
          {!assessment ? (
            <label className="flex h-10 cursor-pointer items-center gap-2 rounded-[6px] px-2 text-small text-muted hover:bg-sunken md:h-8">
              <input
                type="checkbox"
                defaultChecked={item.is_preview}
                onChange={(e) => start(() => togglePreview(item.id, courseId, e.target.checked))}
                className="size-4 accent-[#d9480f] md:size-3.5"
              />
              Preview
            </label>
          ) : null}
          <span className="label-mono num w-12 text-right text-muted md:w-14">{item.duration_seconds != null ? formatDuration(item.duration_seconds) : "—"}</span>
          {modules.length > 1 ? (
            <select
              aria-label={`Move ${item.title} to another module`}
              value=""
              onChange={(e) => e.target.value && start(async () => { await moveLessonToModule(item.id, courseId, e.target.value); })}
              className="h-10 max-w-[7.5rem] rounded-[6px] border border-transparent bg-transparent px-1.5 text-small text-muted hover:border-line md:h-8"
            >
              <option value="">Move to…</option>
              {modules.filter((m) => m.id !== moduleId).map((m, i) => (
                <option key={m.id} value={m.id}>{`${i + 1}. ${m.title}`.slice(0, 40)}</option>
              ))}
            </select>
          ) : null}
          {assessment ? (
            <Link href={`/admin/courses/${courseId}/quiz/${item.id}`} className="flex h-10 items-center rounded-[6px] px-3 text-small font-medium hover:bg-sunken md:h-8 md:px-2.5">
              Edit questions
            </Link>
          ) : (
            <Button type="button" variant="ghost" size="sm" className="px-3 text-small md:h-8 md:px-2.5" onClick={() => setEditing((e) => !e)}>
              {editing ? "Close" : "Edit"}
            </Button>
          )}
          <DeleteButton label={item.title} pending={pending} onConfirm={() => start(async () => { await deleteLesson(item.id, courseId); })} />
        </div>
      </div>
      {editing ? (
        <div className="border-t border-line bg-paper/50 p-3 sm:p-4">
          <EditVideo courseId={courseId} lesson={item} onDone={() => setEditing(false)} />
        </div>
      ) : null}
    </li>
  );
}

function IntroVideo({ courseId, module }: { courseId: string; module: AdminModule }) {
  const [mode, setMode] = useState<"idle" | "add" | "edit">("idle");
  const [pending, start] = useTransition();
  const intro = module.intro;
  if (mode === "add") return <AddVideo courseId={courseId} moduleId={module.id} intro onDone={() => setMode("idle")} />;
  if (mode === "edit" && intro) return <EditVideo courseId={courseId} lesson={intro} onDone={() => setMode("idle")} />;
  if (!intro)
    return (
      <button type="button" onClick={() => setMode("add")} className="flex min-h-12 w-full items-center gap-3 rounded-[8px] border border-dashed border-line px-4 text-left text-small text-muted hover:border-ink/30 hover:text-ink">
        <PlayCircle className="size-4" strokeWidth={1.75} aria-hidden="true" />
        Add an intro video for this module <span className="text-faint">(optional, plays first)</span>
      </button>
    );
  const thumb = intro.video_id ? youTubeThumbnail(intro.video_id) : null;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-[8px] border border-line bg-surface p-2 sm:flex-nowrap sm:pr-3">
      <div className="flex aspect-video w-28 shrink-0 items-center justify-center overflow-hidden rounded-[4px] bg-theater-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {thumb ? <img src={thumb} alt="" className="size-full object-cover" /> : <span className="label-mono text-[10px] text-faint">Playlist</span>}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="label-mono text-[11px] text-accent-text">Intro video</span>
        <span className="truncate text-[14px] font-medium">{intro.title}</span>
      </div>
      <span className="label-mono num text-muted">{formatDuration(intro.duration_seconds)}</span>
      <Button type="button" variant="ghost" size="sm" className="px-3 text-small md:h-8" onClick={() => setMode("edit")}>Edit</Button>
      <DeleteButton label="intro video" pending={pending} onConfirm={() => start(async () => { await deleteLesson(intro.id, courseId); })} />
    </div>
  );
}

function ModuleHeader({ courseId, module, index, count }: { courseId: string; module: AdminModule; index: number; count: number }) {
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const [state, action, saving] = useActionState(updateModule.bind(null, module.id, courseId), null as ActionState);
  useOnSuccess(state, () => setEditing(false));
  const fe = state?.ok ? {} : state?.fieldErrors ?? {};
  const all = module.intro ? [module.intro, ...module.items] : module.items;
  const total = all.reduce((s, l) => s + (l.duration_seconds ?? 0), 0);

  if (editing)
    return (
      <form action={action} className="flex flex-col gap-4">
        <Field label="Module title" htmlFor={`${module.id}-mt`} error={fe.title}>
          <Input id={`${module.id}-mt`} name="title" defaultValue={module.title} maxLength={140} required />
        </Field>
        <Field label="Description" htmlFor={`${module.id}-md`} hint="optional">
          <Textarea id={`${module.id}-md`} name="description" rows={2} defaultValue={module.description} />
        </Field>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <FormMessage state={state?.ok ? null : state} />
          <Button type="button" variant="secondary" size="sm" onClick={() => setEditing(false)}>Cancel</Button>
          <Button type="submit" size="sm" disabled={saving}>{saving ? "Saving…" : "Save module"}</Button>
        </div>
      </form>
    );

  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
      <div className="flex min-w-0 flex-col gap-1">
        <span className="label-mono num text-[11px] text-muted">
          Module {String(index + 1).padStart(2, "0")} · {all.length} {all.length === 1 ? "item" : "items"}
          {total ? ` · ${formatTotalDuration(total)}` : ""}
        </span>
        <h3 className="text-heading font-semibold break-words">{module.title}</h3>
        {module.description ? <p className="max-w-[72ch] text-small text-muted">{module.description}</p> : null}
      </div>
      <div className="flex items-center gap-1">
        <button type="button" aria-label="Move module up" disabled={index === 0 || pending} onClick={() => start(async () => { await moveModule(module.id, courseId, -1); })} className="flex size-10 items-center justify-center rounded-[6px] text-muted hover:bg-sunken disabled:opacity-30 md:size-8">
          <ArrowUp className="size-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
        <button type="button" aria-label="Move module down" disabled={index === count - 1 || pending} onClick={() => start(async () => { await moveModule(module.id, courseId, 1); })} className="flex size-10 items-center justify-center rounded-[6px] text-muted hover:bg-sunken disabled:opacity-30 md:size-8">
          <ArrowDown className="size-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
        <Button type="button" variant="ghost" size="sm" className="px-3 text-small md:h-8 md:px-2.5" onClick={() => setEditing(true)}>Edit</Button>
        <DeleteButton label={`module ${module.title} and everything in it`} pending={pending} onConfirm={() => start(async () => { await deleteModule(module.id, courseId); })} />
      </div>
    </div>
  );
}

function ModuleCard({ courseId, module, index, modules }: { courseId: string; module: AdminModule; index: number; modules: AdminModule[] }) {
  const [items, setItems] = useState(module.items);
  const [prevItems, setPrevItems] = useState(module.items);
  if (module.items !== prevItems) {
    setPrevItems(module.items);
    setItems(module.items);
  }
  const [adding, setAdding] = useState<null | "video" | "quiz" | "test">(null);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  function onDragEnd(e: DragEndEvent) {
    if (!e.over || e.active.id === e.over.id) return;
    const next = arrayMove(items, items.findIndex((l) => l.id === e.active.id), items.findIndex((l) => l.id === e.over!.id));
    setItems(next);
    start(async () => {
      const res = await reorderLessons(courseId, module.id, next.map((l) => l.id));
      setError(res.error ?? null);
    });
  }

  return (
    <li className="flex flex-col gap-4 rounded-[10px] border border-line bg-paper p-3 sm:p-5">
      <ModuleHeader courseId={courseId} module={module} index={index} count={modules.length} />
      <IntroVideo courseId={courseId} module={module} />
      {items.length ? (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={items.map((l) => l.id)} strategy={verticalListSortingStrategy}>
            <ol className="overflow-hidden rounded-[8px] border border-line" aria-label={`Sub-modules in ${module.title}`}>
              {items.map((l, i) => (
                <ItemRow key={l.id} item={l} n={`${index + 1}.${i + 1}`} courseId={courseId} modules={modules} moduleId={module.id} />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
      ) : (
        <p className="text-small text-muted">No sub-modules yet. Add a video, a practice quiz or a graded test.</p>
      )}
      {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
      {adding === "video" ? <AddVideo courseId={courseId} moduleId={module.id} intro={false} onDone={() => setAdding(null)} /> : null}
      {adding === "quiz" || adding === "test" ? <AddAssessment courseId={courseId} moduleId={module.id} kind={adding} onDone={() => setAdding(null)} /> : null}
      {!adding ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={() => setAdding("video")}><PlayCircle className="size-4" strokeWidth={1.75} aria-hidden="true" />Video</Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => setAdding("quiz")}><ListChecks className="size-4" strokeWidth={1.75} aria-hidden="true" />Practice quiz</Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => setAdding("test")}><ClipboardCheck className="size-4" strokeWidth={1.75} aria-hidden="true" />Graded test</Button>
        </div>
      ) : null}
    </li>
  );
}

function AddModule({ courseId, first }: { courseId: string; first: boolean }) {
  const [open, setOpen] = useState(first);
  const [formKey, setFormKey] = useState(0);
  const [state, action, pending] = useActionState(addModule.bind(null, courseId), null as ActionState);
  useOnSuccess(state, () => setFormKey((k) => k + 1));
  const fe = state?.ok ? {} : state?.fieldErrors ?? {};
  if (!open) return <div><Button type="button" size="sm" onClick={() => setOpen(true)}>+ Add module</Button></div>;
  return (
    <form key={formKey} action={action} className="flex flex-col gap-4 rounded-[10px] border border-dashed border-line p-4 sm:p-5">
      <span className="label-mono font-medium">New module</span>
      <Field label="Module title" htmlFor="new-module-title" error={fe.title}>
        <Input id="new-module-title" name="title" maxLength={140} placeholder="Week 1 · Foundations" required />
      </Field>
      <Field label="Description" htmlFor="new-module-description" hint="optional">
        <Textarea id="new-module-description" name="description" rows={2} />
      </Field>
      <div className="flex flex-wrap items-center justify-end gap-3">
        <FormMessage state={state} />
        {!first ? <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(false)}>Close</Button> : null}
        <Button type="submit" size="sm" disabled={pending}>{pending ? "Adding…" : "Add module"}</Button>
      </div>
    </form>
  );
}

export function CurriculumBuilder({ courseId, modules }: { courseId: string; modules: AdminModule[] }) {
  return (
    <div className="flex flex-col gap-4">
      {modules.length ? (
        <ol className="flex flex-col gap-4">
          {modules.map((m, i) => (
            <ModuleCard key={m.id} courseId={courseId} module={m} index={i} modules={modules} />
          ))}
        </ol>
      ) : null}
      <AddModule courseId={courseId} first={modules.length === 0} />
    </div>
  );
}
