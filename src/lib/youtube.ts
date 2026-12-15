const ID = /^[A-Za-z0-9_-]{11}$/;
const LIST = /^[A-Za-z0-9_-]{12,64}$/;
/** Playlists are stored in lesson_media.video_id with this prefix, e.g. "list:PLxxxx". */
const LIST_PREFIX = "list:";

export function isPlaylist(stored: string): boolean {
  return stored.startsWith(LIST_PREFIX);
}

/**
 * Extract what a lesson stores from any common YouTube URL form, or a bare ID:
 * an 11-character video ID, or "list:<playlistId>" for a playlist link without a specific video.
 * A watch link that has both v= and list= keeps the single video.
 */
export function parseYouTubeId(input: string): string | null {
  const raw = input.trim();
  if (ID.test(raw)) return raw;
  if (raw.startsWith(LIST_PREFIX) && LIST.test(raw.slice(LIST_PREFIX.length))) return raw;
  let url: URL;
  try {
    url = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\.|^m\./, "");
  let id: string | null = null;
  if (host === "youtu.be") {
    id = url.pathname.slice(1).split("/")[0];
  } else if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "music.youtube.com") {
    if (url.pathname === "/watch") id = url.searchParams.get("v");
    else {
      const m = url.pathname.match(/^\/(embed|shorts|live|v)\/([^/?#]+)/);
      if (m && m[2] !== "videoseries") id = m[2];
    }
    if (!id) {
      const list = url.searchParams.get("list");
      if (list && LIST.test(list)) return LIST_PREFIX + list;
    }
  }
  return id && ID.test(id) ? id : null;
}

export function youTubeEmbedUrl(stored: string): string {
  if (isPlaylist(stored)) {
    const list = encodeURIComponent(stored.slice(LIST_PREFIX.length));
    return `https://www.youtube-nocookie.com/embed/videoseries?list=${list}&rel=0&modestbranding=1`;
  }
  return `https://www.youtube-nocookie.com/embed/${stored}?rel=0&modestbranding=1`;
}

/** A link that opens the video or playlist on YouTube (used to show what is stored in the editor). */
export function youTubeWatchUrl(stored: string): string {
  return isPlaylist(stored)
    ? `https://www.youtube.com/playlist?list=${stored.slice(LIST_PREFIX.length)}`
    : `https://youtu.be/${stored}`;
}

/** Thumbnail for a single video; playlists have no fixed thumbnail URL. */
export function youTubeThumbnail(stored: string): string | null {
  return isPlaylist(stored) ? null : `https://img.youtube.com/vi/${stored}/hqdefault.jpg`;
}

export function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null) return "--:--";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function formatTotalDuration(seconds: number): string {
  if (seconds <= 0) return "";
  const minutes = Math.max(1, Math.round(seconds / 60));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/** "12:30" or "1:02:03" → seconds. */
export function parseDuration(input: string): number | null {
  const v = input.trim();
  if (!v) return null;
  if (!/^\d{1,3}(:\d{1,2}){0,2}$/.test(v)) return null;
  return v.split(":").reduce((acc, part) => acc * 60 + Number(part), 0);
}
