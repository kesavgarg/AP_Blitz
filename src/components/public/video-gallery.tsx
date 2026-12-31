"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { displayFont } from "@/lib/fonts";

const RotatingGallery = dynamic(() => import("@/components/fx/rotating-gallery"), { ssr: false });

export type GalleryVideo = {
  id: string;
  title: string;
  label: string;
  cover: string;
  embed: string | null;
  href: string;
  color: string;
};

const W = 720;
const H = 1280;

/** Paints one 9:16 card: the cover (or a colour field if there isn't one), then its title. */
async function paintCard(video: GalleryVideo) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, video.color);
  bg.addColorStop(1, "#1a0b10");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const img = new Image();
  img.src = video.cover;
  const ok = await img.decode().then(() => true, () => false);
  if (ok && img.naturalWidth) {
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const w = img.naturalWidth * s;
    const h = img.naturalHeight * s;
    ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
  }
  const shade = ctx.createLinearGradient(0, H * 0.58, 0, H);
  shade.addColorStop(0, "rgba(14,6,8,0)");
  shade.addColorStop(1, "rgba(14,6,8,0.92)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);

  const family = displayFont.style.fontFamily;
  await document.fonts.load(`700 58px ${family}`).catch(() => undefined);
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#fff3e6";
  ctx.font = `700 58px ${family}`;
  const lines: string[] = [];
  let line = "";
  for (const word of video.title.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > W - 104 && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  const shown = lines.slice(0, 3);
  if (lines.length > 3) shown[2] = `${shown[2]}…`;
  shown.forEach((text, i) => ctx.fillText(text, 52, H - 74 - (shown.length - 1 - i) * 64));
  ctx.fillStyle = "#ffb088";
  ctx.font = `600 34px ${family}`;
  ctx.fillText(video.label, 52, H - 74 - shown.length * 64 - 8);
  return canvas.toDataURL("image/jpeg", 0.86);
}

export function VideoGallery({ videos }: { videos: GalleryVideo[] }) {
  const [images, setImages] = useState<string[]>([]);
  const [wide, setWide] = useState(true);
  const [open, setOpen] = useState<GalleryVideo | null>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const key = videos.map((v) => v.id).join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const list = useMemo(() => videos, [key]);

  // Paint the cards only once the section is close, so the covers don't slow the first screen.
  useEffect(() => {
    let alive = true;
    const host = hostRef.current;
    if (!host) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        Promise.all(list.map(paintCard)).then((done) => alive && setImages(done));
      },
      { rootMargin: "900px" },
    );
    io.observe(host);
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => {
      alive = false;
      io.disconnect();
      mq.removeEventListener("change", sync);
    };
  }, [list]);

  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      before?.focus();
    };
  }, [open]);

  const onOpen = useCallback((i: number) => setOpen(list[i] ?? null), [list]);
  const cardWidth = wide ? 306 : 236;

  return (
    <div className="grid items-center gap-8 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
      <div
        ref={hostRef}
        className="relative h-[34rem] md:h-[44rem]"
        style={{
          maskImage: "linear-gradient(180deg, transparent, #000 14%, #000 86%, transparent)",
          WebkitMaskImage: "linear-gradient(180deg, transparent, #000 14%, #000 86%, transparent)",
        }}
      >
        {images.length ? (
          <RotatingGallery
            images={images}
            background="transparent"
            cardWidth={cardWidth}
            cardHeight={Math.round((cardWidth * 16) / 9)}
            spacing={20}
            radius={26}
            rotation={{ spin: 2.4, twist: 2, axis: "y" }}
            scrollLock={false}
            scrollSensitivity={5}
            smoothing={4}
            idle={26}
            onOpen={onOpen}
          />
        ) : null}
      </div>

      <ul className="divide-y divide-white/10">
        {list.slice(0, 7).map((video) => (
          <li key={video.id}>
            <button
              type="button"
              onClick={() => setOpen(video)}
              className="group flex w-full items-baseline justify-between gap-4 py-4 text-left"
            >
              <span className="font-display text-xl font-semibold leading-tight text-paper/85 transition group-hover:text-volt md:text-2xl">
                {video.title}
              </span>
              <span className="shrink-0 text-sm text-paper/45">{video.label}</span>
            </button>
          </li>
        ))}
      </ul>

      {open ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4 backdrop-blur-xl"
          onClick={() => setOpen(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={open.title}
            className="popup-in w-full max-w-[24rem]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspect-[9/16] max-h-[76vh] w-full overflow-hidden rounded-[1.8rem] bg-black">
              {open.embed ? (
                <iframe
                  className="h-full w-full"
                  src={open.embed}
                  title={open.title}
                  allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              ) : null}
            </div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <a
                href={open.href}
                {...(open.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="velour"
              >
                Open it full size
              </a>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setOpen(null)}
                className="glass rounded-full px-5 py-2.5 text-sm font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
