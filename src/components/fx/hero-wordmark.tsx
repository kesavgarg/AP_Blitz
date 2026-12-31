"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { wordmarkFont } from "@/lib/fonts";

const VectorWordmark = dynamic(() => import("@/components/fx/vector-wordmark"), { ssr: false });

/** The interactive AP BLITZ lettering. The real heading text stays in the page for screen readers and search. */
export function HeroWordmark() {
  const [drawn, setDrawn] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  // The outline effect is sized in pixels, so it follows the width or it swallows the whole word on a phone.
  const [width, setWidth] = useState(1120);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const watch = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width) || 1120));
    watch.observe(box);
    return () => watch.disconnect();
  }, []);

  return (
    <div ref={boxRef} className="relative aspect-[1200/250] w-full" style={{ containerType: "inline-size" }}>
      {/* The same lettering in plain text, there from the first paint until the interactive one is drawn over it. */}
      <span
        aria-hidden="true"
        className="absolute inset-0 grid place-items-center whitespace-nowrap text-white"
        style={{
          fontFamily: wordmarkFont.style.fontFamily,
          fontWeight: 900,
          fontSize: `${(186 / 1200) * 100}cqw`,
          lineHeight: 1,
          letterSpacing: "-0.02em",
          textShadow: "0.017em 0.017em 0 #545459, 0.034em 0.034em 0 #545459, 0.05em 0.05em 0 #545459",
          visibility: drawn ? "hidden" : "visible",
        }}
      >
        <span>
          AP <span className="text-volt">BLITZ</span>
        </span>
      </span>
      <VectorWordmark
        text="AP BLITZ"
        accentWord="BLITZ"
        accentWordColor="#ff9b5c"
        accentWordShade="#ff8430"
        onDrawn={() => setDrawn(true)}
        background="transparent"
        textColor="#ffffff"
        shade="#dcdce0"
        accent="rgba(255, 145, 77, 0.95)"
        reach={Math.round(width * 0.27)}
        speed={Math.max(14, Math.round(width * 0.036))}
        font={{
          fontFamily: wordmarkFont.style.fontFamily,
          fontWeight: 900,
          fontSize: "186px",
          lineHeight: "1em",
          letterSpacing: "-0.02em",
        }}
        style={{ minWidth: 0, minHeight: 0, position: "absolute", inset: 0, touchAction: "pan-y" }}
      />
    </div>
  );
}
