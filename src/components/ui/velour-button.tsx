"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { displayFont } from "@/lib/fonts";
import { cn } from "@/lib/utils";

const VelourBolster = dynamic(() => import("@/components/fx/velour-bolster"), { ssr: false });

const FABRIC = { ember: "#ff8a3d", rose: "#ff5f93" };
// Soft folds lit from the front. Deep folds and side light turn the orange brown.
const CLOTH = {
  hem: 5, nap: 45, fuzz: 0.45, glow: 0, pile: 45, sheen: 100, spotX: -2, spotY: -26.7,
  cutoff: 96, shadow: 12, spotSize: 46, wrinkles: 24, lightAngle: 35, lightHeight: 78,
};

/**
 * The plush velour button in AP Blitz colours.
 * With no `href` it submits the form it sits in; with one it navigates.
 * Every one of these is its own WebGL canvas, so keep it to the main action on a
 * page and use the `.velour` class for buttons that repeat down a list.
 */
export function VelourButton({
  children,
  href,
  newTab,
  onClick,
  pendingLabel = "Working…",
  tone = "ember",
  width = 190,
  height = 54,
  className,
}: {
  children: string;
  href?: string;
  newTab?: boolean;
  onClick?: () => void;
  pendingLabel?: string;
  tone?: keyof typeof FABRIC;
  width?: number;
  height?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);
  const router = useRouter();
  const { pending } = useFormStatus();
  const k = height / 172; // the component draws a 172px-tall button in a 1200×800 frame

  function press() {
    if (pending) return;
    if (onClick) return onClick();
    if (href) {
      if (newTab) window.open(href, "_blank", "noopener");
      else router.push(href);
      return;
    }
    ref.current?.closest("form")?.requestSubmit();
  }

  const plain = cn("velour !absolute inset-0 !p-0", tone === "rose" && "velour-rose", ready && "invisible");
  const plainStyle = { fontSize: Math.round(height * 0.3) };

  return (
    <span
      ref={ref}
      className={cn("relative inline-block shrink-0 align-middle", pending && "pointer-events-none opacity-60", className)}
      style={{ width, height }}
    >
      {/* A normal button that works before the fabric is drawn, and on devices that can't draw it. */}
      {href ? (
        <Link href={href} {...(newTab ? { target: "_blank", rel: "noopener" } : {})} className={plain} style={plainStyle}>
          {children}
        </Link>
      ) : (
        <button type={onClick ? "button" : "submit"} onClick={onClick} disabled={pending} className={plain} style={plainStyle}>
          {pending ? pendingLabel : children}
        </button>
      )}
      <span
        className={cn("pointer-events-none absolute left-1/2 top-1/2 block -translate-x-1/2 -translate-y-1/2", !ready && "invisible")}
        style={{ width: 1200 * k, height: 800 * k }}
      >
        <VelourBolster
          text={pending ? pendingLabel : children}
          onClick={press}
          onReady={setReady}
          background="transparent"
          fabric={FABRIC[tone]}
          advanced={CLOTH}
          textColor="#170a03"
          buttonWidth={width / k}
          buttonHeight={172}
          font={{ fontFamily: displayFont.style.fontFamily, fontWeight: 800, fontSize: 56 }}
          style={{ overflow: "visible", pointerEvents: "none", aspectRatio: "auto" }}
        />
      </span>
    </span>
  );
}
