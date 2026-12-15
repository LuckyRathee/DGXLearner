import type { Lesson, LessonKind, Module } from "@/lib/types";

export interface ModuleNode {
  module: Module;
  intro: Lesson | null;
  items: Lesson[];
  /** Intro first, then items: the order learners go through the module. */
  all: Lesson[];
  totalSeconds: number;
}

export interface Curriculum {
  modules: ModuleNode[];
  /** Every item in course order. Lock rules and next/previous use this order. */
  ordered: Lesson[];
}

const byPos = <T extends { position: number; created_at: string }>(a: T, b: T) =>
  a.position - b.position || a.created_at.localeCompare(b.created_at);

/** Total video time, or null unless every video has a length: a partial total would understate the course. */
export function videoSeconds(lessons: Array<Pick<Lesson, "kind" | "duration_seconds">>): number | null {
  const videos = lessons.filter((l) => l.kind === "video");
  return videos.length && videos.every((l) => l.duration_seconds) ? videos.reduce((s, l) => s + l.duration_seconds!, 0) : null;
}

/** Course order: module position, then the module's intro video, then item position. */
export function buildCurriculum(modules: Module[], lessons: Lesson[]): Curriculum {
  const nodes = [...modules].sort(byPos).map((module) => {
    const mine = lessons.filter((l) => l.module_id === module.id);
    const intro = mine.find((l) => l.is_intro) ?? null;
    const items = mine.filter((l) => !l.is_intro).sort(byPos);
    const all = intro ? [intro, ...items] : items;
    return { module, intro, items, all, totalSeconds: videoSeconds(all) ?? 0 };
  });
  return { modules: nodes, ordered: nodes.flatMap((n) => n.all) };
}

export const kindLabel: Record<LessonKind, string> = { video: "Video", quiz: "Practice quiz", test: "Graded test" };

/** Videos before `lessonId` (in course order) that aren't in `done`. Mirrors videos_left_before() in the database. */
export function videosLeftBefore(ordered: Lesson[], lessonId: string, done: Set<string>): Lesson[] {
  const i = ordered.findIndex((l) => l.id === lessonId);
  return ordered.slice(0, Math.max(i, 0)).filter((l) => l.kind === "video" && !done.has(l.id));
}
