"use client";

import { useEffect, useId, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/**
 * Filters rows that are already on the page. Rows carry `data-find="words to match"`, and anything
 * marked `data-find-group` disappears when all of its rows do.
 */
export function ListFilter({ within, label, className }: { within: string; label: string; className?: string }) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [none, setNone] = useState(false);

  useEffect(() => {
    const root = document.getElementById(within);
    if (!root) return;
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const apply = () => {
      let shown = 0;
      root.querySelectorAll<HTMLElement>("[data-find]").forEach((row) => {
        const text = row.dataset.find!.toLowerCase();
        const hit = words.every((word) => text.includes(word));
        if (row.hidden === hit) row.hidden = !hit;
        if (hit) shown += 1;
      });
      root.querySelectorAll<HTMLElement>("[data-find-group]").forEach((group) => {
        const empty = words.length > 0 && !group.querySelector("[data-find]:not([hidden])");
        if (group.hidden !== empty) group.hidden = empty;
        if (words.length && !empty && group instanceof HTMLDetailsElement && !group.open) group.open = true;
      });
      setNone(words.length > 0 && shown === 0);
    };
    apply();
    // The page refreshes itself while people work, so filter new rows too.
    const watch = new MutationObserver(apply);
    watch.observe(root, { childList: true, subtree: true });
    return () => watch.disconnect();
  }, [query, within]);

  return (
    <div className={className}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="relative">
        <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 opacity-55" />
        <input
          id={id}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={label}
          className={cn("w-full rounded-full border border-current/15 bg-black/20 py-2.5 pl-10 pr-4 text-sm")}
        />
      </div>
      {none ? (
        <p role="status" className="px-4 pt-3 text-sm opacity-65">
          Nothing matches “{query.trim()}”.
        </p>
      ) : null}
    </div>
  );
}
