"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icon";

/** The phone's own share sheet when there is one, otherwise it copies the link. */
export function ShareButton({ title, path }: { title: string; path: string }) {
  const [said, setSaid] = useState("");

  async function share() {
    const url = new URL(path, window.location.origin).toString();
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ title, url }).catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setSaid("Link copied");
    } catch {
      setSaid("Copy the link from the address bar");
    }
    window.setTimeout(() => setSaid(""), 2200);
  }

  return (
    <button type="button" onClick={share} className="glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold">
      <Icon name="send" />
      <span aria-live="polite">{said || "Share"}</span>
    </button>
  );
}
