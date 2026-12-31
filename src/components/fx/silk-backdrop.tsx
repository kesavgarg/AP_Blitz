"use client";

import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";

const HoneyFold = dynamic(() => import("@/components/fx/honey-fold"), { ssr: false });

/** Black cloth in the logo's greys, dulled down to a background. Put `data-silk-zone` on the section it sits in. */
export function SilkBackdrop({ className, strength = 0.34 }: { className?: string; strength?: number }) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div
        className="absolute inset-0"
        style={{
          opacity: strength,
          filter: "saturate(0)",
          maskImage: "linear-gradient(180deg, #000 0%, #000 48%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(180deg, #000 0%, #000 48%, transparent 100%)",
        }}
      >
        <HoneyFold
          background="#7c7c84"
          baseColor="#34343a"
          accentColor="#08080a"
          speed={22}
          scale={96}
          angle={38}
          hover={55}
          cycle={0}
          style={{ aspectRatio: "auto" }}
        />
      </div>
    </div>
  );
}
