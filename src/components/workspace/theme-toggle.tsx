"use client";

import { useEffect } from "react";
import { useStored } from "@/lib/use-stored";

export function ThemeToggle() {
  const [saved, save] = useStored("apblitz-workspace-theme");
  const dark = saved !== "light";

  useEffect(() => {
    const root = document.getElementById("workspace-root");
    root?.classList.toggle("ws-dark", dark);
    root?.classList.toggle("ws-light", !dark);
  }, [dark]);

  return (
    <button type="button" onClick={() => save(dark ? "light" : "dark")} className="rounded-full border border-white/15 px-3.5 py-2">
      {dark ? "Light mode" : "Dark mode"}
    </button>
  );
}
