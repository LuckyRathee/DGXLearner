"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { WatchState } from "@/lib/types";
import { saveWatch } from "../../actions";
import { summarize, type WatchStatus as Status } from "./watch-status";

/** Two samples further apart than this mean the learner skipped, so the gap earns no credit. */
const MAX_STEP = 3;

const WatchContext = createContext<Status | null>(null);
const SetWatchContext = createContext<(s: Status) => void>(() => {});

export function WatchProvider({ initial, children }: { initial: Status; children: ReactNode }) {
  const [status, setStatus] = useState(initial);
  return (
    <WatchContext.Provider value={status}>
      <SetWatchContext.Provider value={setStatus}>{children}</SetWatchContext.Provider>
    </WatchContext.Provider>
  );
}

export function useWatchStatus() {
  return useContext(WatchContext);
}

function addRange(ranges: Array<[number, number]>, a: number, b: number) {
  const all = [...ranges, [a, b] as [number, number]].sort((x, y) => x[0] - y[0]);
  const out: Array<[number, number]> = [];
  for (const r of all) {
    const last = out[out.length - 1];
    if (last && r[0] <= last[1] + 0.5) last[1] = Math.max(last[1], r[1]);
    else out.push([r[0], r[1]]);
  }
  return out;
}

/* ─── YouTube IFrame API ─────────────────────────────────────────────────── */

interface YTPlayer {
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  getVideoData(): { video_id: string };
  getPlaylist(): string[] | null;
  destroy(): void;
}
type YTNamespace = { Player: new (el: HTMLElement, opts: Record<string, unknown>) => YTPlayer; PlayerState: { PLAYING: number; ENDED: number; PAUSED: number } };
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YTNamespace> | null = null;
function loadYouTubeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  apiPromise ??= new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve(window.YT!);
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.async = true;
    document.head.appendChild(s);
  });
  return apiPromise;
}

/**
 * Plays a YouTube video or playlist and, when `track` is on, records the seconds actually played.
 * Progress is saved every 15 seconds of play, on pause and when the video ends.
 */
export function TrackedPlayer({
  stored,
  title,
  courseId,
  lessonId,
  slug,
  track,
  initialWatched,
  alreadyDone,
}: {
  stored: string;
  title: string;
  courseId: string;
  lessonId: string;
  slug: string;
  track: boolean;
  initialWatched: WatchState;
  alreadyDone: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const setStatus = useContext(SetWatchContext);
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const watched = useRef<WatchState>(initialWatched ?? {});
  const ids = useRef<string[]>(stored.startsWith("list:") ? [] : [stored]);
  const done = useRef(alreadyDone);
  const dirty = useRef(false);
  /** Once complete, always complete (a saved completion outranks partial ranges). */
  const push = useCallback((s: Status) => setStatus({ ...s, done: s.done || done.current, pct: s.done || done.current ? 100 : s.pct }), [setStatus]);

  const flush = useCallback(
    (force = false) => {
      if (!track || (!dirty.current && !force)) return;
      dirty.current = false;
      const s = summarize(watched.current, ids.current);
      const justFinished = s.done && !done.current;
      if (s.done) done.current = true;
      void saveWatch(courseId, lessonId, slug, watched.current, s.done).then(() => {
        if (justFinished) router.refresh();
      });
    },
    [track, courseId, lessonId, slug, router],
  );

  useEffect(() => {
    let player: YTPlayer | null = null;
    let timer: number | undefined;
    let last: { vid: string; t: number; d: number } | null = null;
    let sinceSave = 0;
    let cancelled = false;
    const isList = stored.startsWith("list:");

    /** Credits continuous play from `from` to `to`; anything longer than MAX_STEP was a skip. */
    const credit = (vid: string, from: number, to: number, d: number) => {
      if (to <= from || to - from > MAX_STEP) return;
      const prev = watched.current[vid];
      watched.current = { ...watched.current, [vid]: { duration: d, ranges: addRange(prev?.ranges ?? [], from, to) } };
      dirty.current = true;
      push(summarize(watched.current, ids.current));
    };

    loadYouTubeApi()
      .then((YT) => {
        if (cancelled || !host.current) return;
        const el = document.createElement("div");
        host.current.replaceChildren(el);
        player = new YT.Player(el, {
          host: "https://www.youtube-nocookie.com",
          width: "100%",
          height: "100%",
          ...(isList ? {} : { videoId: stored }),
          playerVars: {
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            ...(isList ? { listType: "playlist", list: stored.slice(5) } : {}),
          },
          events: {
            onReady: () => {
              const iframe = host.current?.querySelector("iframe");
              if (iframe) {
                iframe.title = title;
                iframe.className = "size-full";
              }
            },
            onError: () => setFailed(true),
            onStateChange: (e: { data: number }) => {
              if (!player) return;
              if (isList) {
                const list = player.getPlaylist();
                if (list?.length && ids.current.length !== list.length) {
                  ids.current = list;
                  push(summarize(watched.current, ids.current));
                }
              }
              if (e.data === YT.PlayerState.PAUSED || e.data === YT.PlayerState.ENDED) {
                // Sampling is once a second, so also count the moment between the last sample and stopping.
                if (last) credit(last.vid, last.t, e.data === YT.PlayerState.ENDED ? last.d : player.getCurrentTime(), last.d);
                last = null;
                flush();
              }
            },
          },
        });

        // Sample once a second while playing; only continuous play earns credit.
        timer = window.setInterval(() => {
          if (!player || player.getPlayerState?.() !== YT.PlayerState.PLAYING) return;
          const vid = player.getVideoData()?.video_id;
          const t = player.getCurrentTime();
          const d = player.getDuration();
          if (!vid || !d) return;
          if (last && last.vid === vid) credit(vid, last.t, t, d);
          else {
            // A playlist moved on by itself: count the end of the previous video. Then count this one's start.
            if (last) credit(last.vid, last.t, last.d, last.d);
            credit(vid, 0, t, d);
          }
          sinceSave += 1;
          if (sinceSave >= 15 || (summarize(watched.current, ids.current).done && !done.current)) {
            sinceSave = 0;
            flush();
          }
          last = { vid, t, d };
        }, 1000);
      })
      .catch(() => setFailed(true));

    const onHide = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onHide);
      flush();
      player?.destroy();
    };
  }, [stored, title, flush, push]);

  if (failed)
    return (
      <div className="flex size-full items-center justify-center p-6 text-center text-small text-[#a3a39e]">
        This video couldn&apos;t load. Check your connection, or open it on YouTube.
      </div>
    );
  return <div ref={host} className="size-full" />;
}
