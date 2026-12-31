"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { sayTime, spokenSeconds, spokenWords } from "@/lib/script-time";

const OUTLINE = "HOOK:\n\n\nPOINT 1:\n\n\nPOINT 2:\n\n\nOUTRO:\nComment NOTES for the study guide.";

/**
 * The script text box. It shows how long the script takes to say, saves with Cmd+S, warns before you
 * leave with unsaved words, and keeps a copy on this device in case the page closes.
 */
export function ScriptEditor({ id, body, className }: { id: string; body: string; className?: string }) {
  const box = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(body);
  const [lost, setLost] = useState<string | null>(null);
  const { pending } = useFormStatus();
  const key = `apblitz-script-draft:${id}`;
  // Browsers send line breaks as \r\n, so compare without them.
  const plain = (value: string) => value.replace(/\r\n/g, "\n");
  const dirty = plain(text) !== plain(body);
  const words = spokenWords(text);

  // Words typed last time that never got saved.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const kept = window.localStorage.getItem(key);
        if (kept && plain(kept) !== plain(body) && kept.trim()) setLost(kept);
        else window.localStorage.removeItem(key);
      } catch {
        // No storage: nothing to bring back.
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [key, body]);

  const type = useCallback(
    (value: string) => {
      setText(value);
      setLost(null);
      try {
        window.localStorage.setItem(key, value);
      } catch {
        // The Save button still works.
      }
    },
    [key],
  );

  useEffect(() => {
    if (!dirty || pending) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, pending]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "s") return;
      e.preventDefault();
      box.current?.form?.requestSubmit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div>
      {lost ? (
        <div role="status" className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-volt/15 px-4 py-3 text-sm text-ink">
          You have words from last time that weren&apos;t saved.
          <span className="flex gap-2">
            <button type="button" onClick={() => type(lost)} className="velour !px-4 !py-2 !text-sm">
              Bring them back
            </button>
            <button
              type="button"
              onClick={() => {
                window.localStorage.removeItem(key);
                setLost(null);
              }}
              className="rounded-full px-3 py-2"
            >
              Throw away
            </button>
          </span>
        </div>
      ) : null}
      <textarea
        ref={box}
        name="body"
        aria-label="Script"
        value={text}
        onChange={(e) => type(e.target.value)}
        rows={18}
        className={className}
        placeholder={"HOOK:\n\nPOINT 1:\n\nPOINT 2:\n\nOUTRO:"}
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 text-sm text-ink/60">
        <p>
          {words ? (
            <>
              <strong className="text-ink">{sayTime(spokenSeconds(text))}</strong> to say, {words} {words === 1 ? "word" : "words"}
            </>
          ) : (
            <button type="button" onClick={() => type(OUTLINE)} className="underline underline-offset-4">
              Start from the usual outline
            </button>
          )}
        </p>
        <p aria-live="polite">{pending ? "Saving…" : dirty ? "Not saved yet" : words ? "Saved" : ""}</p>
      </div>
    </div>
  );
}
