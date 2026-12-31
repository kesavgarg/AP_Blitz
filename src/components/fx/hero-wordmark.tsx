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
    <div ref={boxRef} className="relative aspect-[1200/330] w-full" style={{ containerType: "inline-size" }}>
      {/* The same lettering in plain text, there from the first paint until the interactive one is drawn over it. */}
      <span
        aria-hidden="true"
        className="absolute inset-0 grid place-items-center whitespace-nowrap text-[#fff3e6]"
        style={{
          fontFamily: wordmarkFont.style.fontFamily,
          fontWeight: 800,
          fontSize: `${(262 / 1200) * 100}cqw`,
          lineHeight: 1,
          letterSpacing: "-0.045em",
          transform: "translateY(-2.4cqw)",
          visibility: drawn ? "hidden" : "visible",
        }}
      >
        AP BLITZ
      </span>
      <VectorWordmark
        text="AP BLITZ"
        onDrawn={() => setDrawn(true)}
        background="transparent"
        textColor="#fff3e6"
        shade="#ff7a3c"
        accent="rgba(255, 190, 160, 0.75)"
        reach={Math.round(width * 0.27)}
        speed={Math.max(14, Math.round(width * 0.036))}
        font={{
          fontFamily: wordmarkFont.style.fontFamily,
          fontWeight: 800,
          fontSize: "262px",
          lineHeight: "1em",
          letterSpacing: "-0.045em",
        }}
        style={{ minWidth: 0, minHeight: 0, position: "absolute", inset: 0, touchAction: "pan-y" }}
      />
    </div>
  );
}
