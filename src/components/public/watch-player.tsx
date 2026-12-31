"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { instagramEmbedFromUrl, youtubeIdFromUrl } from "@/lib/utils";
import { formatTimestamp } from "@/lib/videos";
import { recordProgressAction } from "@/actions/library";
import { cn } from "@/lib/utils";

const YOUTUBE = "https://www.youtube.com";
const SAVE_EVERY = 15; // seconds of video between saves
const ENDED = 0;
const PAUSED = 2;

export function WatchPlayer({
  videoId,
  title,
  url,
  platform,
  chapters,
  canSaveProgress,
  resumeAt = 0,
  next,
}: {
  videoId: string;
  title: string;
  url: string;
  platform: string;
  chapters: { id: string; label: string; seconds: number }[];
  canSaveProgress: boolean;
  /** Where this student stopped last time. */
  resumeAt?: number;
  next?: { id: string; title: string } | null;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const saved = useRef(resumeAt);
  // The start point is fixed for the life of the page, so saving never reloads the video.
  const [start] = useState(resumeAt);
  const [time, setTime] = useState(resumeAt);
  const [ended, setEnded] = useState(false);
  const youtubeId = youtubeIdFromUrl(url);
  const instagram = instagramEmbedFromUrl(url);

  const save = useCallback(
    (seconds: number) => {
      if (!canSaveProgress) return;
      saved.current = seconds;
      recordProgressAction(videoId, seconds).catch(() => undefined);
    },
    [canSaveProgress, videoId],
  );

  const tell = useCallback((message: object) => frame.current?.contentWindow?.postMessage(JSON.stringify(message), YOUTUBE), []);

  // YouTube's player reports its time to the page once we say we're listening.
  useEffect(() => {
    if (!youtubeId) return;
    let heard = false;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== YOUTUBE || e.source !== frame.current?.contentWindow || typeof e.data !== "string") return;
      let info: { currentTime?: number; playerState?: number } | null = null;
      try {
        info = JSON.parse(e.data).info;
      } catch {
        return;
      }
      heard = true;
      if (!info || typeof info !== "object") return;
      if (typeof info.currentTime === "number") {
        const now = info.currentTime;
        setTime(now);
        if (Math.abs(now - saved.current) >= SAVE_EVERY) save(now);
      }
      if (typeof info.playerState === "number") {
        setEnded(info.playerState === ENDED);
        if (info.playerState === ENDED) save(0); // finished: next time starts from the top
        if (info.playerState === PAUSED && typeof info.currentTime === "number") save(info.currentTime);
      }
    };
    window.addEventListener("message", onMessage);
    const knock = window.setInterval(() => {
      if (heard) window.clearInterval(knock);
      else tell({ event: "listening", id: videoId });
    }, 500);
    return () => {
      window.removeEventListener("message", onMessage);
      window.clearInterval(knock);
    };
  }, [youtubeId, videoId, save, tell]);

  function jump(seconds: number) {
    tell({ event: "command", func: "seekTo", args: [seconds, true] });
    tell({ event: "command", func: "playVideo", args: [] });
    setTime(seconds);
    save(seconds);
    frame.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  const playing = chapters.findLast((chapter) => chapter.seconds <= time + 0.5);

  return (
    <div className={cn("grid gap-6", chapters.length > 0 && "lg:grid-cols-[1.4fr_0.8fr]")}>
      <div>
        {youtubeId ? (
          <>
            <div className="aspect-video overflow-hidden rounded-[1.6rem] border border-white/10 bg-black">
              <iframe
                ref={frame}
                className="h-full w-full"
                src={`${YOUTUBE}/embed/${youtubeId}?enablejsapi=1&playsinline=1&rel=0${start > 5 ? `&start=${Math.floor(start)}` : ""}`}
                title={title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
            {start > 5 && !ended ? (
              <p className="mt-3 text-sm text-paper/65">
                Starting where you left off, at {formatTimestamp(start)}.{" "}
                <button type="button" onClick={() => jump(0)} className="font-semibold text-paper underline decoration-volt decoration-2 underline-offset-4">
                  Start over
                </button>
              </p>
            ) : null}
            {ended && next ? (
              <div role="status" className="popup-in glass mt-4 flex flex-wrap items-center justify-between gap-4 rounded-[1.6rem] p-5">
                <p className="min-w-0">
                  <span className="block text-sm text-paper/60">Up next</span>
                  <span className="font-display text-xl font-bold">{next.title}</span>
                </p>
                <Link href={`/videos/watch/${next.id}`} className="velour">
                  Keep going
                </Link>
              </div>
            ) : null}
          </>
        ) : instagram ? (
          <div className="mx-auto max-w-md overflow-hidden rounded-[1.6rem] border border-white/10 bg-black">
            <iframe
              className="h-[36rem] w-full"
              src={instagram}
              title={title}
              allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
            />
            <div className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-paper/70">Blank? Instagram sometimes blocks this.</p>
              <a href={url} target="_blank" rel="noopener noreferrer" className="velour shrink-0 !py-2.5 !text-sm">
                Open on Instagram
              </a>
            </div>
          </div>
        ) : (
          <div className="glass rounded-[1.6rem] p-8">
            <p className="font-display text-2xl">This one plays on its own site.</p>
            <a href={url} target="_blank" rel="noopener noreferrer" className="velour mt-4">
              Open video
            </a>
          </div>
        )}
      </div>
      {chapters.length ? (
        <aside className="rounded-[1.6rem] border border-white/10 bg-black/40 p-4">
          <h2 className="font-display text-2xl">In this video</h2>
          {platform !== "youtube" ? <p className="mt-2 text-sm text-paper/60">Skip to these times in the video.</p> : null}
          <ol className="mt-4 space-y-2">
            {chapters.map((chapter) => {
              const on = youtubeId ? chapter === playing : false;
              const row = "flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-3 text-left";
              const inside = (
                <>
                  <span>{chapter.label}</span>
                  <span className={cn("text-sm font-semibold tabular-nums", on ? "opacity-80" : "text-volt")}>{formatTimestamp(chapter.seconds)}</span>
                </>
              );
              return (
                <li key={chapter.id}>
                  {youtubeId ? (
                    <button
                      type="button"
                      aria-current={on ? "true" : undefined}
                      onClick={() => jump(chapter.seconds)}
                      className={cn(row, on ? "bg-volt font-semibold text-[#170a03]" : "bg-white/5 hover:bg-white/10")}
                    >
                      {inside}
                    </button>
                  ) : (
                    <div className={cn(row, "bg-white/5")}>{inside}</div>
                  )}
                </li>
              );
            })}
          </ol>
        </aside>
      ) : null}
    </div>
  );
}
