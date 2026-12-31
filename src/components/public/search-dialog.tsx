"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { SUBJECTS } from "@/lib/subjects";
import { cn } from "@/lib/utils";

type Hit = { href: string; title: string; note: string; color?: string };

const PAGES: (Hit & { words: string })[] = [
  { href: "/exams", title: "Exam dates and countdown", note: "Page", words: "exam dates countdown calendar may schedule test" },
  { href: "/student/plan", title: "My study plan", note: "Page", words: "study plan schedule units weekly timer" },
  { href: "/join", title: "Join the team", note: "Page", words: "join team apply roles video script" },
  { href: "/about", title: "How AP Blitz works", note: "Page", words: "about who founder" },
];

function localHits(query: string): Hit[] {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  const subjects = SUBJECTS.filter((s) => `${s.name} ${s.short}`.toLowerCase().includes(q)).slice(0, 4);
  return [
    ...subjects.map((s) => ({ href: `/videos/${s.slug}`, title: s.name, note: "Class", color: s.color })),
    ...PAGES.filter((p) => p.words.includes(q) || p.title.toLowerCase().includes(q)),
  ];
}

/** Search from anywhere: the button, "/" or Cmd+K. Arrow keys move, Enter opens. */
export function SearchButton({ className }: { className?: string }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const listId = useId();
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{ q: string; hits: Hit[]; failed?: boolean }>({ q: "", hits: [] });
  const [at, setAt] = useState(0);
  const q = query.trim();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
      if ((e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        if (!dialog.current?.open) dialog.current?.showModal();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!q) return;
    const stop = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: stop.signal });
        const data = (await res.json()) as { videos: { id: string; title: string; unit: string | null; subject: string; color: string }[] };
        setFound({
          q,
          failed: !res.ok,
          hits: data.videos.map((v) => ({ href: `/videos/watch/${v.id}`, title: v.title, note: [v.subject, v.unit].filter(Boolean).join(", "), color: v.color })),
        });
      } catch {
        if (!stop.signal.aborted) setFound({ q, hits: [], failed: true });
      }
    }, 160);
    return () => {
      window.clearTimeout(timer);
      stop.abort();
    };
  }, [q]);

  const waiting = Boolean(q) && found.q !== q;
  const hits = q ? [...localHits(q), ...found.hits] : [];
  const current = Math.min(at, Math.max(0, hits.length - 1));

  function go(hit?: Hit) {
    if (!hit) return;
    dialog.current?.close();
    router.push(hit.href);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-label="Search videos"
        title="Search (press /)"
        className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full text-paper/75 hover:bg-white/10 hover:text-paper", className)}
      >
        <Icon name="search" className="h-5 w-5" />
      </button>
      <dialog
        ref={dialog}
        aria-label="Search AP Blitz"
        onClose={() => {
          setQuery("");
          setAt(0);
        }}
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="popup-in m-0 mx-auto mt-[12vh] w-[min(40rem,calc(100vw-1.5rem))] max-w-none overflow-hidden rounded-[1.8rem] bg-[#17171a] p-0 text-paper shadow-2xl ring-1 ring-white/14 backdrop:bg-black/65 backdrop:backdrop-blur-sm"
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-5">
          <Icon name="search" className="h-5 w-5 text-paper/50" />
          <input
            autoFocus
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setAt(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                setAt((current + (e.key === "ArrowDown" ? 1 : hits.length - 1)) % Math.max(1, hits.length));
              }
              if (e.key === "Enter") go(hits[current]);
            }}
            role="combobox"
            aria-expanded={hits.length > 0}
            aria-controls={listId}
            aria-activedescendant={hits.length ? `${listId}-${current}` : undefined}
            aria-label="Search videos, classes and pages"
            placeholder="Search a topic, unit or class"
            className="h-16 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-paper/45 [&::-webkit-search-cancel-button]:hidden"
          />
          <button type="button" onClick={() => dialog.current?.close()} className="rounded-full px-3 py-2 text-sm text-paper/60 hover:text-paper">
            Close
          </button>
        </div>
        <ul id={listId} role="listbox" aria-label="Results" className="max-h-[52vh] overflow-y-auto p-2 empty:hidden">
          {hits.map((hit, i) => (
            <li
              key={hit.href}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === current}
              onClick={() => go(hit)}
              onPointerMove={() => setAt(i)}
              className={cn("flex cursor-pointer items-center gap-3 rounded-2xl px-4 py-3", i === current && "bg-white/10")}
            >
              <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: hit.color ?? "rgba(255,255,255,0.35)" }} />
              <span className="min-w-0">
                <span className="block truncate font-semibold">{hit.title}</span>
                <span className="block truncate text-sm text-paper/60">{hit.note}</span>
              </span>
            </li>
          ))}
        </ul>
        <p role="status" className="px-6 py-4 text-sm text-paper/60 empty:hidden">
          {!q
            ? "Try a topic like “neurons” or a class like “World”."
            : hits.length
              ? null
              : waiting
                ? "Searching…"
                : found.failed
                  ? "Search didn’t load. Check your connection and try again."
                  : "No video on that yet. Students with an account can request one."}
        </p>
      </dialog>
    </>
  );
}
