/* Watch-progress maths, shared by the lesson page (server) and the player (client), so it must not live in a "use client" file. */
import type { WatchState } from "@/lib/types";

/** Share of a video that must actually be played (not skipped) for it to count as watched. */
export const WATCH_THRESHOLD = 0.95;

export type WatchStatus = { done: boolean; pct: number; videos: number; videosDone: number };

export function covered(ranges: Array<[number, number]>) {
  return ranges.reduce((s, [a, b]) => s + (b - a), 0);
}

export function summarize(state: WatchState, ids: string[]): WatchStatus {
  const fractions = ids.map((id) => {
    const v = state[id];
    return v && v.duration > 0 ? Math.min(1, covered(v.ranges) / v.duration) : 0;
  });
  const videosDone = fractions.filter((f) => f >= WATCH_THRESHOLD).length;
  const pct = ids.length ? Math.floor((fractions.reduce((s, f) => s + f, 0) / ids.length) * 100) : 0;
  return { done: ids.length > 0 && videosDone === ids.length, pct, videos: ids.length, videosDone };
}

export function initialWatchStatus(stored: string | null, watched: WatchState, done: boolean): WatchStatus {
  if (!stored) return { done, pct: done ? 100 : 0, videos: 0, videosDone: 0 };
  if (stored.startsWith("list:")) {
    // The playlist's length is only known once the player loads; until then show what's saved.
    const ids = Object.keys(watched ?? {});
    const s = summarize(watched ?? {}, ids);
    return { ...s, done, pct: done ? 100 : s.pct };
  }
  const s = summarize(watched ?? {}, [stored]);
  return { ...s, done: done || s.done };
}
