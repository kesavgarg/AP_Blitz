"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";

const STUDY = 25 * 60;
const BREAK = 5 * 60;

/** 25 minutes on, 5 off. It counts from the clock, so it stays right when the tab is in the background. */
export function FocusTimer() {
  const [mode, setMode] = useState<"study" | "break">("study");
  const [left, setLeft] = useState(STUDY);
  const [running, setRunning] = useState(false);
  const ends = useRef(0);
  const title = useRef("");

  useEffect(() => {
    if (!running) return;
    title.current = document.title;
    const tick = () => {
      const seconds = Math.max(0, Math.round((ends.current - Date.now()) / 1000));
      setLeft(seconds);
      document.title = `${clock(seconds)} ${mode === "study" ? "Focus" : "Break"}`;
      if (seconds > 0) return;
      setRunning(false);
      chime();
      const next = mode === "study" ? "break" : "study";
      setMode(next);
      setLeft(next === "study" ? STUDY : BREAK);
    };
    const timer = window.setInterval(tick, 500);
    return () => {
      window.clearInterval(timer);
      document.title = title.current;
    };
  }, [running, mode]);

  function toggle() {
    if (!running) ends.current = Date.now() + left * 1000;
    setRunning(!running);
  }

  const total = mode === "study" ? STUDY : BREAK;
  return (
    <section aria-label="Focus timer" className="glass flex items-center gap-4 rounded-[1.8rem] py-3 pl-5 pr-3">
      <div>
        <p className="flex items-center gap-2 text-sm text-paper/65">
          <Icon name="clock" /> {mode === "study" ? "Focus" : "Break"}
        </p>
        <p role="timer" className="font-display text-3xl font-bold tabular-nums">
          {clock(left)}
        </p>
      </div>
      <div className="flex flex-col gap-1.5">
        <button type="button" onClick={toggle} className="velour !px-5 !py-2 !text-sm">
          {running ? "Pause" : left < total ? "Resume" : "Start"}
        </button>
        <button
          type="button"
          disabled={!running && left === total && mode === "study"}
          onClick={() => {
            setRunning(false);
            setMode("study");
            setLeft(STUDY);
          }}
          className="rounded-full px-4 py-1.5 text-sm text-paper/65 hover:text-paper"
        >
          Reset
        </button>
      </div>
    </section>
  );
}

function clock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function chime() {
  try {
    const ctx = new AudioContext();
    [660, 880].forEach((pitch, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const at = ctx.currentTime + i * 0.22;
      osc.frequency.value = pitch;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.2, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.5);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.55);
    });
  } catch {
    // Some browsers keep the sound off. The timer still switches to the break.
  }
}
