"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { STAR_TILE, STARS } from "@/lib/stars";

// The star background (.mesh) tiles public/stars.svg at 560px. This draws the
// same stars in the same places, and pulls the ones near the cursor together.
const TILE_PX = 560;
const SCALE = TILE_PX / STAR_TILE;
const PULL_RADIUS = 230; // px around the cursor that feel it
const PULL = 0.72; // share of the way a star near the cursor moves toward it
const STIFF = 190; // spring strength: higher snaps in faster, like a magnet
const DAMP = 13; // below 2·√STIFF, so stars overshoot a touch and wobble like water
const DRAG = 0.03; // how much the cursor's motion sweeps nearby stars along

// A few stars are the torn-paper ones from the logo's background (public/stars-paper.webp).
const PAPER_CELL = 68;
const PAPER_KINDS = 6;
const PAPER_ODDS = 0.055;
/** A steady 0 to 1 for each star, different in every tile, so the paper stars never line up in a grid. */
function chance(n: number, tx: number, ty: number) {
  const v = Math.sin(n * 12.9898 + tx * 78.233 + (ty + 1) * 50.6606) * 43758.5453;
  return v - Math.floor(v);
}

/** Finds the star background on the page and makes its stars react to the cursor. */
export function InteractiveStars() {
  const [host, setHost] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const find = () => {
      const el = document.querySelector<HTMLElement>(".mesh");
      setHost((prev) => (prev === el ? prev : el));
    };
    find();
    const mo = new MutationObserver(find);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, []);

  if (!host) return null;
  return createPortal(<StarCanvas host={host} />, host);
}

function StarCanvas({ host }: { host: HTMLElement }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    host.classList.add("stars-live");

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const offsets = new Map<number, { x: number; y: number; vx: number; vy: number }>();
    const pointer = { x: -1e4, y: -1e4, vx: 0, vy: 0, on: false, t: 0 };
    const faint = host.dataset.stars === "faint"; // working pages keep the stars quiet behind small text
    const paper = new Image();
    paper.onload = () => schedule();
    paper.src = "/stars-paper.webp";
    let lastFrame = 0;
    let raf = 0;
    let w = 0;
    let h = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      schedule();
    };

    // One frame: draw every star in view, easing each toward its pulled spot.
    const draw = (now: number) => {
      raf = 0;
      const dt = Math.min(1 / 30, lastFrame ? (now - lastFrame) / 1000 : 1 / 60);
      lastFrame = now;
      // the cursor's sweep fades quickly once it stops
      const fade = Math.exp(-dt * 10);
      pointer.vx *= fade;
      pointer.vy *= fade;
      const sweep = Math.hypot(pointer.vx, pointer.vy) * DRAG;
      const cap = sweep > 36 ? 36 / sweep : 1; // never fling stars more than ~36px
      const rect = host.getBoundingClientRect();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const tx0 = Math.floor((0 - rect.left) / TILE_PX) - 1;
      const tx1 = Math.floor((w - rect.left) / TILE_PX) + 1;
      const ty0 = Math.floor((0 - rect.top) / TILE_PX) - 1;
      const ty1 = Math.floor((h - rect.top) / TILE_PX) + 1;
      let moving = false;
      const seen = new Set<number>();
      for (let ty = ty0; ty <= ty1; ty++) {
        for (let tx = tx0; tx <= tx1; tx++) {
          for (let i = 0; i < STARS.length; i += 4) {
            const bx = rect.left + tx * TILE_PX + STARS[i] * SCALE;
            const by = rect.top + ty * TILE_PX + STARS[i + 1] * SCALE;
            if (bx < -40 || by < -40 || bx > w + 40 || by > h + 40) continue;
            const key = ((ty + 512) * 1024 + (tx + 512)) * 128 + i / 4;
            let tox = 0;
            let toy = 0;
            if (pointer.on && !reduced) {
              const dx = pointer.x - bx;
              const dy = pointer.y - by;
              const d = Math.hypot(dx, dy);
              if (d < PULL_RADIUS) {
                // smooth falloff: strong near the cursor, fading to nothing at the edge
                const f = 1 - d / PULL_RADIUS;
                const k = PULL * f * f * (3 - 2 * f);
                tox = dx * k + pointer.vx * DRAG * cap * f;
                toy = dy * k + pointer.vy * DRAG * cap * f;
              }
            }
            let o = offsets.get(key);
            if (!o && (tox !== 0 || toy !== 0)) {
              o = { x: 0, y: 0, vx: 0, vy: 0 };
              offsets.set(key, o);
            }
            let x = bx;
            let y = by;
            if (o) {
              // spring toward the pulled spot, slightly underdamped for a liquid wobble
              o.vx += ((tox - o.x) * STIFF - o.vx * DAMP) * dt;
              o.vy += ((toy - o.y) * STIFF - o.vy * DAMP) * dt;
              o.x += o.vx * dt;
              o.y += o.vy * dt;
              const settled =
                Math.abs(tox - o.x) < 0.05 && Math.abs(toy - o.y) < 0.05 && Math.abs(o.vx) < 0.5 && Math.abs(o.vy) < 0.5;
              if (!settled) moving = true;
              if (tox === 0 && toy === 0 && settled) offsets.delete(key);
              else seen.add(key);
              x += o.x;
              y += o.y;
            }
            ctx.globalAlpha = STARS[i + 3];
            const luck = chance(i / 4, tx, ty);
            if (luck < PAPER_ODDS && paper.complete && paper.naturalWidth) {
              const n = Math.floor((luck / PAPER_ODDS) * 997);
              const size = 20 + (n % 7) * 2.5;
              ctx.save();
              ctx.globalAlpha = (0.4 + (n % 4) * 0.12) * (faint ? 0.35 : 1);
              ctx.translate(x, y);
              ctx.rotate(n * 1.7 + (o ? (o.x + o.y) * 0.03 : 0));
              ctx.drawImage(paper, (n % PAPER_KINDS) * PAPER_CELL, 0, PAPER_CELL, PAPER_CELL, -size / 2, -size / 2, size, size);
              ctx.restore();
              continue;
            }
            ctx.beginPath();
            ctx.arc(x, y, STARS[i + 2] * SCALE, 0, Math.PI * 2);
            ctx.fillStyle = "#fff";
            ctx.fill();
          }
        }
      }
      // stars that scrolled out of view drop their pull
      for (const key of offsets.keys()) if (!seen.has(key)) offsets.delete(key);
      ctx.globalAlpha = 1;
      if (moving || Math.abs(pointer.vx) + Math.abs(pointer.vy) > 2) schedule();
      else lastFrame = 0;
    };

    function schedule() {
      if (!raf) raf = requestAnimationFrame(draw);
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const now = performance.now();
      const el = (now - pointer.t) / 1000;
      if (pointer.on && el > 0 && el < 0.1) {
        const k = Math.min(1, el * 20);
        pointer.vx += ((e.clientX - pointer.x) / el - pointer.vx) * k;
        pointer.vy += ((e.clientY - pointer.y) / el - pointer.vy) * k;
      }
      pointer.t = now;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.on = true;
      schedule();
    };
    const onLeave = () => {
      pointer.on = false;
      pointer.vx = 0;
      pointer.vy = 0;
      schedule();
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", schedule, { passive: true, capture: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    const ro = new ResizeObserver(schedule);
    ro.observe(host);

    return () => {
      cancelAnimationFrame(raf);
      host.classList.remove("stars-live");
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", schedule, { capture: true });
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      ro.disconnect();
    };
  }, [host]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", zIndex: -1, pointerEvents: "none" }}
    />
  );
}
