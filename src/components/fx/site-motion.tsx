"use client";

import { useEffect } from "react";

const STEP = 70; // ms between neighbours
const MAX = 8; // later items arrive together, so a long list never keeps anyone waiting

/**
 * Two things for the whole site, mounted once in the root layout:
 *  - `data-stagger` lists that start below the screen arrive one item after another when you reach them.
 *    Lists already on screen do the same from CSS alone. Without JavaScript everything is simply visible.
 *  - Glass and buttons catch the light where the cursor is (`--mx` and `--my`).
 */
export function SiteMotion() {
  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const seen = new WeakSet<Element>();
    const waiting = new Map<Element, Animation[]>();

    const reach = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          waiting.get(entry.target)?.forEach((a) => a.play());
          waiting.delete(entry.target);
          reach.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );

    const scan = () => {
      document.querySelectorAll("[data-stagger]").forEach((list) => {
        if (seen.has(list)) return;
        seen.add(list);
        if (calm || list.getBoundingClientRect().top < window.innerHeight * 0.92) return;
        waiting.set(
          list,
          Array.from(list.children, (child, i) => {
            const a = child.animate(
              [
                { opacity: 0, transform: "translateY(34px) scale(0.97)" },
                { opacity: 1, transform: "none" },
              ],
              { duration: 620, delay: Math.min(i, MAX) * STEP, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "backwards" },
            );
            a.pause();
            return a;
          }),
        );
        reach.observe(list);
      });
    };
    scan();
    const watch = new MutationObserver(scan);
    watch.observe(document.body, { childList: true, subtree: true });

    let frame = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch" || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const el = (e.target as Element | null)?.closest?.<HTMLElement>(".velour, .glass");
        if (!el) return;
        const box = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${Math.round(e.clientX - box.left)}px`);
        el.style.setProperty("--my", `${Math.round(e.clientY - box.top)}px`);
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      watch.disconnect();
      reach.disconnect();
      waiting.forEach((list) => list.forEach((a) => a.cancel()));
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return null;
}
