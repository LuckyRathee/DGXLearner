import { isPlaylist } from "@/lib/youtube";

/* Browser-side YouTube IFrame API: shared by the lesson player and the admin's length reader. */

export interface YTPlayer {
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  getVideoData(): { video_id: string };
  getPlaylist(): string[] | null;
  cueVideoById(id: string): void;
  destroy(): void;
}
export type YTNamespace = {
  Player: new (el: HTMLElement, opts: Record<string, unknown>) => YTPlayer;
  PlayerState: { PLAYING: number; ENDED: number; PAUSED: number };
};
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YTNamespace> | null = null;
export function loadYouTubeApi(): Promise<YTNamespace> {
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

/** The player lists at most this many videos of a playlist, so a longer one can't be added up. */
const PLAYLIST_LIMIT = 200;

/** Checks `read` every 100 ms until it gives a value, or returns null after `ms`. */
async function poll<T>(read: () => T | null | undefined, ms: number): Promise<T | null> {
  for (const end = Date.now() + ms; Date.now() < end; ) {
    const v = read();
    if (v != null) return v;
    await new Promise((r) => setTimeout(r, 100));
  }
  return null;
}

/**
 * Length in seconds of a stored video, or of every video in a stored playlist added together.
 * Null when YouTube doesn't give a full answer (private, removed, embedding switched off, or no connection).
 */
export async function readYouTubeSeconds(stored: string): Promise<number | null> {
  const YT = await Promise.race([loadYouTubeApi(), new Promise<null>((r) => setTimeout(() => r(null), 10_000))]);
  if (!YT) return null;

  // Off screen but still rendered: YouTube doesn't load details into a player with display: none.
  const box = document.createElement("div");
  box.setAttribute("aria-hidden", "true");
  box.inert = true;
  box.style.cssText = "position:fixed;left:-9999px;top:0;width:320px;height:180px";
  const el = document.createElement("div");
  box.append(el);
  document.body.append(box);

  let ready = false;
  let failed = false;
  const list = isPlaylist(stored) ? stored.slice("list:".length) : null;
  const player = new YT.Player(el, {
    width: 320,
    height: 180,
    host: "https://www.youtube-nocookie.com",
    ...(list ? {} : { videoId: stored }),
    playerVars: list ? { listType: "playlist", list } : {},
    events: {
      onReady: () => (ready = true),
      onError: () => (failed = true),
    },
  });

  /** Seconds, or null if the video can't be played here, or undefined if YouTube didn't answer in time. */
  const lengthOf = async (id: string): Promise<number | null | undefined> => {
    const r = await poll(() => {
      if (failed) return -1;
      return player.getVideoData()?.video_id === id && player.getDuration() > 0 ? Math.round(player.getDuration()) : null;
    }, 8_000);
    return r == null ? undefined : r < 0 ? null : r;
  };

  try {
    if (!(await poll(() => ready || null, 10_000))) return null;
    if (!list) return (await lengthOf(stored)) ?? null;

    const ids = await poll(() => (player.getPlaylist()?.length ? player.getPlaylist() : null), 8_000);
    if (!ids || ids.length >= PLAYLIST_LIMIT) return null;
    let total = 0;
    for (const id of new Set(ids)) {
      failed = false;
      player.cueVideoById(id);
      const s = await lengthOf(id);
      if (s === undefined) return null;
      total += s ?? 0; // A private or removed video can't be watched, so it adds nothing.
    }
    return total || null;
  } finally {
    player.destroy();
    box.remove();
  }
}
