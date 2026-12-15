"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { formatTotalDuration } from "@/lib/youtube";
import { readYouTubeSeconds } from "@/lib/youtube-player";
import { saveVideoLengths } from "../actions";

export interface LengthItem {
  id: string;
  title: string;
  stored: string | null;
  seconds: number | null;
}

/** The course's total video time, with a button that reads missing lengths from YouTube in this browser. */
export function VideoLengths({ courseId, videos }: { courseId: string; videos: LengthItem[] }) {
  const [progress, setProgress] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const missing = videos.filter((v) => !v.seconds);
  if (!videos.length) return null;
  const total = videos.reduce((s, v) => s + (v.seconds ?? 0), 0);

  async function read() {
    const todo = missing.length ? missing : videos;
    const found: Array<{ id: string; seconds: number }> = [];
    const failed: string[] = [];
    setProblem(null);
    for (const [i, v] of todo.entries()) {
      setProgress(`Reading ${i + 1} of ${todo.length}…`);
      const seconds = v.stored ? await readYouTubeSeconds(v.stored).catch(() => null) : null;
      if (seconds) found.push({ id: v.id, seconds });
      else failed.push(v.title);
    }
    setProgress("Saving…");
    const res = found.length ? await saveVideoLengths(courseId, found) : null;
    if (res?.error) setProblem(res.error);
    else if (failed.length) setProblem(`YouTube didn't give a length for: ${failed.join(", ")}. Try again, or type it in with Edit.`);
    setProgress(null);
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-[8px] border border-line bg-surface px-4 py-3">
      <div className="flex min-w-0 flex-1 basis-[280px] flex-col gap-0.5">
        <p className="num font-medium">
          {missing.length ? `${missing.length} of ${videos.length} ${videos.length === 1 ? "video has" : "videos have"} no length yet` : `${formatTotalDuration(total)} of video`}
        </p>
        <p className="text-small text-muted">
          {missing.length ? "The course shows its total hours once every video has a length." : "Shown on the course page and cards."}
        </p>
        {problem ? <p role="alert" className="text-small text-danger">{problem}</p> : null}
      </div>
      <Button type="button" size="sm" variant={missing.length ? "primary" : "secondary"} disabled={!!progress} onClick={read}>
        <span aria-live="polite">{progress ?? (missing.length ? "Get lengths from YouTube" : "Check again")}</span>
      </Button>
    </div>
  );
}
