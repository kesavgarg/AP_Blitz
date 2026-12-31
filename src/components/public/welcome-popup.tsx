"use client";

import Link from "next/link";
import { useEffect, useId, useRef } from "react";
import { usePathname } from "next/navigation";
import { useInBrowser, useStored } from "@/lib/use-stored";

const STORAGE_KEY = "apblitz-welcome-dismissed";
const QUIET = ["/apply", "/register", "/forgot-password", "/reset-password", "/login", "/setup-account", "/videos/watch", "/exams"];

export function WelcomePopup({
  instagramUrl,
  signedIn,
}: {
  instagramUrl: string;
  signedIn: boolean;
}) {
  const path = usePathname();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const ready = useInBrowser();
  const [dismissed, setDismissed] = useStored(STORAGE_KEY);
  const quiet = QUIET.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));

  const open = ready && !signedIn && !quiet && dismissed !== "1";

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDismissed("1");
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [open, setDismissed]);

  function close() {
    setDismissed("1");
  }

  function reopen() {
    setDismissed(null);
  }

  if (!ready || quiet) return null;

  return (
    <>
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
              Want to get a 5 on your AP exams?
            </h2>
            <p className="mt-3 text-sm leading-6 text-paper/75">
              Make AP studying easier with free, student-friendly AP review videos.
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <Link
                href="/videos"
                onClick={close}
                className="velour w-full !py-3.5"
              >
                Watch Videos
              </Link>
              {instagramUrl ? (
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-white/15 px-4 py-3 text-center font-semibold"
                >
                  Follow Us on Instagram
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="rounded-full border border-white/10 px-4 py-3 text-center text-sm text-paper/50"
                >
                  Follow Us on Instagram
                  <span className="mt-1 block text-xs">The Instagram link has not been added in settings yet.</span>
                </button>
              )}
              <button type="button" onClick={close} className="rounded-full px-4 py-3 text-sm text-paper/70">
                Maybe Later
              </button>
            </div>
          </div>
        </div>
      ) : signedIn ? null : (
        <button
          type="button"
          onClick={reopen}
          className="fixed bottom-4 left-4 z-40 rounded-full border border-white/15 bg-black/80 px-4 py-2 text-sm font-semibold text-paper backdrop-blur"
        >
          Want a 5?
        </button>
      )}
    </>
  );
}
