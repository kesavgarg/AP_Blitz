"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { sayTime, spokenSeconds, TALK_WPM, type PromptLine } from "@/lib/script-time";
import { useStored } from "@/lib/use-stored";
import { cn } from "@/lib/utils";
import { verticalStream } from "@/lib/vertical-video";

type Prefs = { wpm: number; size: number; mirror: boolean };
const DEFAULTS: Prefs = { wpm: TALK_WPM, size: 44, mirror: false };
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

function readPrefs(raw: string | null): Prefs {
  try {
    const value = JSON.parse(raw ?? "{}") as Partial<Prefs>;
    return {
      wpm: clamp(Number(value.wpm) || DEFAULTS.wpm, 80, 280),
      size: clamp(Number(value.size) || DEFAULTS.size, 24, 96),
      mirror: value.mirror === true,
    };
  } catch {
    return DEFAULTS;
  }
}

/** The 9:16 box in the middle of the screen: what the camera sees is what gets saved. */
const FRAME = "w-[min(100vw,calc(100dvh*9/16))]";

type Phase = "ready" | "counting" | "rolling" | "paused" | "done";
type Clip = { url: string; file: File };

/** iPhones record mp4, most other browsers webm. Ask for mp4 first because every editor opens it. */
function clipType() {
  return ["video/mp4;codecs=avc1,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
}

export function Prompter({ title, lines, back }: { title: string; lines: PromptLine[]; back: string }) {
  const [raw, savePrefs] = useStored("apblitz-prompter");
  const prefs = useMemo(() => readPrefs(raw), [raw]);
  const set = useCallback((change: Partial<Prefs>) => savePrefs(JSON.stringify({ ...prefs, ...change })), [prefs, savePrefs]);
  const [phase, setPhase] = useState<Phase>("ready");
  const [count, setCount] = useState(3);
  const [camera, setCamera] = useState<MediaStream | null>(null);
  const [recording, setRecording] = useState(false);
  const [clip, setClip] = useState<Clip | null>(null);
  const [problem, setProblem] = useState("");
  const view = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLVideoElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const position = useRef(0);
  const words = lines.filter((line) => !line.label).map((line) => line.text).join("\n");
  const seconds = Math.max(1, spokenSeconds(words, prefs.wpm));

  const start = useCallback(() => {
    if (phase === "done") {
      position.current = 0;
      view.current?.scrollTo({ top: 0 });
    }
    // After a pause you're already in place, so only a fresh take gets the countdown.
    if (phase === "paused") setPhase("rolling");
    else {
      setCount(3);
      setPhase("counting");
    }
  }, [phase]);

  const restart = useCallback(() => {
    setPhase("ready");
    position.current = 0;
    view.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const toggle = useCallback(() => {
    if (phase === "rolling") setPhase("paused");
    else if (phase === "counting") setPhase("ready");
    else start();
  }, [phase, start]);

  useEffect(() => {
    if (phase !== "counting") return;
    const timer = window.setTimeout(() => (count > 1 ? setCount(count - 1) : setPhase("rolling")), 850);
    return () => window.clearTimeout(timer);
  }, [phase, count]);

  // The text moves at the speed you talk: its full height over the time the words take.
  useEffect(() => {
    if (phase !== "rolling") return;
    let frame = 0;
    let last = performance.now();
    position.current = view.current?.scrollTop ?? 0;
    const step = (now: number) => {
      const box = view.current;
      const height = text.current?.offsetHeight ?? 0;
      if (!box) return;
      position.current += ((now - last) / 1000) * (height / seconds);
      last = now;
      box.scrollTop = position.current;
      if (position.current >= box.scrollHeight - box.clientHeight - 1 || position.current >= height + 40) setPhase("done");
      else frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [phase, seconds, prefs.size]);

  // Keep the phone's screen on while you read.
  useEffect(() => {
    if (phase !== "rolling" && phase !== "counting" && !camera) return;
    let lock: WakeLockSentinel | null = null;
    let gone = false;
    navigator.wakeLock
      ?.request("screen")
      .then((held) => {
        if (gone) held.release();
        else lock = held;
      })
      .catch(() => undefined);
    return () => {
      gone = true;
      lock?.release().catch(() => undefined);
    };
  }, [phase, camera]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^(INPUT|SELECT|TEXTAREA)$/.test((e.target as HTMLElement).tagName) && e.key !== "Escape") return;
      if (e.key === " ") {
        e.preventDefault();
        toggle();
      } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        set({ wpm: clamp(prefs.wpm + (e.key === "ArrowUp" ? 5 : -5), 80, 280) });
      } else if (e.key.toLowerCase() === "r") restart();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, restart, set, prefs.wpm]);

  useEffect(() => {
    if (preview.current) preview.current.srcObject = camera;
    return () => camera?.getTracks().forEach((track) => track.stop());
  }, [camera]);
  useEffect(() => () => {
    if (clip) URL.revokeObjectURL(clip.url);
  }, [clip]);

  async function openCamera() {
    setProblem("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setProblem("This browser can't film here. The script still works, so film with your camera app.");
      return;
    }
    try {
      setCamera(
        await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } },
          audio: { echoCancellation: false, noiseSuppression: true },
        }),
      );
    } catch (err) {
      setProblem(
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "The camera is blocked. Allow the camera and microphone for this site in your browser, then try again."
          : "No camera or microphone was found on this device.",
      );
    }
  }

  function closeCamera() {
    if (recorder.current?.state === "recording") recorder.current.stop();
    setCamera(null);
  }

  function record() {
    if (!camera || !preview.current?.videoWidth) return;
    let tall: ReturnType<typeof verticalStream>;
    try {
      tall = verticalStream(preview.current, camera);
    } catch {
      setProblem("This browser can't film tall videos. Try Chrome or Safari, or film with your camera app.");
      return;
    }
    const type = clipType();
    const chunks: Blob[] = [];
    const take = new MediaRecorder(tall.stream, { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: 10_000_000 });
    take.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    take.onstop = () => {
      tall.stop();
      setRecording(false);
      setPhase((now) => (now === "rolling" || now === "counting" ? "paused" : now));
      if (!chunks.length) return;
      const kind = (take.mimeType || type || "video/webm").split(";")[0];
      const name = `${title.replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "ap-blitz"}.${kind === "video/mp4" ? "mp4" : "webm"}`;
      const file = new File(chunks, name, { type: kind });
      setClip({ url: URL.createObjectURL(file), file });
    };
    recorder.current = take;
    setClip(null);
    take.start(1000);
    setRecording(true);
    restart();
    setCount(3);
    setPhase("counting");
  }

  async function saveClip() {
    if (!clip) return;
    // On a phone the share sheet is how you get a video into Photos.
    if (window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [clip.file] })) {
      await navigator.share({ files: [clip.file] }).catch(() => undefined);
      return;
    }
    const link = document.createElement("a");
    link.href = clip.url;
    link.download = clip.file.name;
    link.click();
  }

  const rolling = phase === "rolling" || phase === "counting";
  const chip = "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white/12 px-4 text-sm font-semibold text-white";

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-black text-white" data-prompter={phase}>
      {camera ? (
        <div className={cn("absolute inset-0 m-auto aspect-[9/16] overflow-hidden ring-1 ring-white/25 sm:rounded-2xl", FRAME)}>
          <video ref={preview} autoPlay muted playsInline className="h-full w-full -scale-x-100 object-cover opacity-55" />
        </div>
      ) : null}

      <div className={cn("relative z-10 flex items-center justify-between gap-3 bg-black/60 px-4 py-3 transition-opacity", rolling && "opacity-35 focus-within:opacity-100 hover:opacity-100")}>
        <Link href={back} className={chip}>
          Close
        </Link>
        <p className="min-w-0 flex-1 truncate text-center text-sm text-white/75">
          <span className="font-semibold text-white">{title}</span>, about {sayTime(seconds)}
        </p>
        <button type="button" onClick={camera ? closeCamera : openCamera} className={chip}>
          <Icon name="camera" />
          <span className="max-sm:sr-only">{camera ? "Turn camera off" : "Film here"}</span>
        </button>
      </div>
      {problem ? (
        <p role="alert" className="relative z-10 bg-coral px-4 py-3 text-center text-sm font-medium text-[#170a03]">
          {problem}
        </p>
      ) : null}

      <div className={cn("relative min-h-0 flex-1", camera && cn("mx-auto", FRAME))}>
        {/* Read at this line: it sits near the top, close to where the camera is. */}
        <span aria-hidden="true" className="pointer-events-none absolute left-0 top-[24%] z-10 h-0 w-0 border-y-[11px] border-l-[16px] border-y-transparent border-l-volt" />
        <div
          ref={view}
          onClick={toggle}
          className={cn("no-scrollbar h-full cursor-pointer overflow-y-auto px-7 [mask-image:linear-gradient(transparent,#000_16%,#000_62%,transparent)]", !camera && "md:px-[12vw]", prefs.mirror && "-scale-x-100")}
        >
          <div className="h-[22vh]" />
          <div ref={text} className="font-semibold leading-[1.34] [text-shadow:0_2px_14px_rgba(0,0,0,0.9)]" style={{ fontSize: prefs.size }}>
            {lines.length ? (
              lines.map((line, i) =>
                line.label ? (
                  <p key={i} className="pb-1 pt-6 text-[0.42em] font-bold text-volt">
                    {line.text.replace(/:$/, "")}
                  </p>
                ) : (
                  <p key={i} className="pb-[0.5em]">
                    {line.text}
                  </p>
                ),
              )
            ) : (
              <p>This script has no words yet.</p>
            )}
          </div>
          <div className="h-[78vh]" />
        </div>
        {phase === "counting" ? (
          <p role="status" className="pointer-events-none absolute inset-0 grid place-items-center font-display text-[9rem] font-black text-volt [text-shadow:0_6px_40px_#000]">
            {count}
          </p>
        ) : null}
      </div>

      {clip && !recording ? (
        <div role="status" className="relative z-10 mx-auto mb-3 flex w-[min(34rem,calc(100%-1.5rem))] items-center gap-4 rounded-[1.6rem] bg-[#1b1b1f] p-3">
          <video src={clip.url} controls playsInline className="aspect-[9/16] h-48 shrink-0 rounded-xl bg-black object-contain" />
          <div>
            <p className="font-semibold">Your take is ready.</p>
            <p className="text-sm text-white/65">It&apos;s 9:16, ready for Reels. Save it before you close this page.</p>
            <button type="button" onClick={saveClip} className="velour mt-2 !py-2 !text-sm">
              Save video
            </button>
          </div>
        </div>
      ) : null}

      <div className="relative z-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 bg-black/70 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
        <div className="flex items-center gap-2">
          {camera ? (
            <button
              type="button"
              onClick={() => (recording ? recorder.current?.stop() : record())}
              className={cn("inline-flex h-12 items-center gap-2 rounded-full px-6 font-bold", recording ? "bg-[#fff] text-[#111]" : "bg-[#ff3b30] text-white")}
            >
              <span aria-hidden="true" className={cn("h-3.5 w-3.5 bg-current", recording ? "rounded-[3px]" : "rounded-full")} />
              {recording ? "Stop" : "Record"}
            </button>
          ) : null}
          <button type="button" onClick={toggle} className={camera ? chip : "velour !h-12 !px-7"}>
            {phase === "rolling" ? "Pause" : phase === "counting" ? "Cancel" : phase === "paused" ? "Keep going" : phase === "done" ? "Again" : camera ? "Practice" : "Start"}
          </button>
          <button type="button" onClick={restart} className={chip}>
            Top
          </button>
          <button type="button" aria-pressed={prefs.mirror} onClick={() => set({ mirror: !prefs.mirror })} className={cn(chip, prefs.mirror && "bg-[#fff] text-[#111]")}>
            Mirror
          </button>
        </div>
        <Slider label="Speed" value={prefs.wpm} min={80} max={280} step={5} onChange={(wpm) => set({ wpm })} />
        <Slider label="Size" value={prefs.size} min={24} max={96} step={2} onChange={(size) => set({ size })} />
        <p className="w-full text-center text-xs text-white/55 max-md:hidden">{camera ? "The box is what gets saved, 9:16 like a Reel. " : ""}Space starts and pauses. Up and down change the speed. R goes back to the top.</p>
      </div>
    </div>
  );
}

function Slider({ label, value, onChange, ...range }: { label: string; value: number; min: number; max: number; step: number; onChange: (value: number) => void }) {
  return (
    <label className="flex items-center gap-3 text-sm text-white/80">
      {label}
      <input type="range" value={value} {...range} onChange={(e) => onChange(Number(e.target.value))} className="h-11 w-28 accent-[#ff914d] md:w-36" />
    </label>
  );
}
