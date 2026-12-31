"use client";

import Link from "next/link";
import { useEffect } from "react";
import { DECLINED_KEY, readGuestVideo, rememberGuestVideo } from "@/lib/guest-watch";
import { useStored } from "@/lib/use-stored";

export function RegisterToWatchMore({ className = "" }: { className?: string }) {
  return (
    <div className={`rounded-2xl border border-volt/40 bg-volt/10 px-4 py-3 text-sm ${className}`}>
      <p>You have to register to watch more videos.</p>
      <Link href="/register" className="mt-3 inline-flex rounded-full bg-volt px-4 py-2 font-semibold text-ink">
        Become a Blitzer
      </Link>
    </div>
  );
}

/** Records the one free video after they choose Not now. */
export function GuestWatchClaim({ videoId }: { videoId: string }) {
  const used = useStored(DECLINED_KEY)[0] === "1";

  useEffect(() => {
    if (used && !readGuestVideo()) rememberGuestVideo(videoId);
  }, [used, videoId]);

  if (!used) return null;
  return <RegisterToWatchMore className="mt-4" />;
}
