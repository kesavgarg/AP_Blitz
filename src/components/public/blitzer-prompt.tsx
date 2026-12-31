"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { RegisterToWatchMore } from "@/components/public/guest-watch";
import { markGuestDeclined, rememberGuestVideo, VIDEO_KEY, watchIdFromPath } from "@/lib/guest-watch";
import { useStored } from "@/lib/use-stored";

const KEY = "apblitz-blitzer-prompt";

function isLibraryDestination(raw: string) {
  const path = raw.split("?")[0];
  return path === "/videos" || path.startsWith("/videos/");
}

export function BlitzerPrompt({
  ask,
  limited = false,
  banner = true,
  children,
}: {
  ask: boolean;
  limited?: boolean;
  /** The watch page shows its own message, so it turns this one off. */
  banner?: boolean;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [href, setHref] = useState<string | null>(null);
  const locked = Boolean(useStored(VIDEO_KEY)[0]) && limited;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [open]);

  function onClickCapture(event: React.MouseEvent<HTMLDivElement>) {
    if (!ask) return;
    if (limited && window.localStorage.getItem("apblitz-guest-declined") === "1") return;
    if (!limited && window.sessionStorage.getItem(KEY) === "1") return;
    const link = (event.target as HTMLElement).closest("a");
    const raw = link?.getAttribute("href");
    if (!raw || !isLibraryDestination(raw)) return;
    event.preventDefault();
    event.stopPropagation();
    setHref(raw);
    setOpen(true);
  }

  function keepBrowsing() {
    if (limited) {
      markGuestDeclined();
      const videoId = href ? watchIdFromPath(href) : null;
      if (videoId) {
        rememberGuestVideo(videoId);
      }
    } else {
      window.sessionStorage.setItem(KEY, "1");
    }
    setOpen(false);
    if (href) router.push(href);
  }

  return (
    <div onClickCapture={onClickCapture}>
      {locked && banner ? (
        <div className="mx-auto max-w-6xl px-4 pt-4">
          <RegisterToWatchMore />
        </div>
      ) : null}
      {children}
      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-black/60 p-4 backdrop-blur-md sm:place-items-center">
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className="popup-in w-full max-w-md glass rounded-[2rem] p-7 text-paper outline-none"
          >
            <h2 id={titleId} className="font-display text-4xl leading-[1]">
              Become a Blitzer
            </h2>
            <p className="mt-3 text-sm leading-6 text-paper/75">
              Make a free account to save videos, pick your AP classes, and request topics. This is not a team application.
              {limited ? " Not now lets you watch one video. After that, you need an account." : ""}
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <Link href="/register" className="velour w-full !py-3.5">
                Become a Blitzer
              </Link>
              <button type="button" onClick={keepBrowsing} className="rounded-full border border-white/15 px-4 py-3 text-sm font-semibold">
                Not now
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
