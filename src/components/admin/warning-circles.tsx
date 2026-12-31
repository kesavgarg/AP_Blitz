"use client";

import { useState } from "react";
import { giveWarning, removeWarning } from "@/actions/warnings";
import { Icon } from "@/components/ui/icon";
import { SubmitButton } from "@/components/ui/submit-button";
import { MAX_WARNINGS } from "@/lib/warning-list";
import { cn } from "@/lib/utils";

export function WarningCircles({
  userId,
  firstName,
  warnings,
  suggestion,
}: {
  userId: string;
  firstName: string;
  warnings: { at: string; note: string; day: string }[];
  suggestion: string;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const picked = open === null ? null : warnings[open];
  const small = "rounded-full px-4 py-2.5 text-sm font-semibold";

  return (
    <>
      <div role="group" aria-label={`Warnings for ${firstName}`} className="flex gap-1">
        {Array.from({ length: MAX_WARNINGS }, (_, i) => {
          const on = i < warnings.length;
          return (
            <button
              key={i}
              type="button"
              aria-expanded={open === i}
              aria-label={on ? `Warning ${i + 1}, ${warnings[i].day}. Take it back` : `Give ${firstName} a warning`}
              onClick={() => setOpen(open === i || (!on && open !== null && open >= warnings.length) ? null : i)}
              className="group grid h-12 w-12 place-items-center rounded-full"
            >
              <span
                className={cn(
                  "grid h-9 w-9 place-items-center rounded-full border-2 transition",
                  on ? "border-coral bg-coral text-[#2a0a05]" : "border-white/30 group-hover:border-coral",
                )}
              >
                {on ? <Icon name="check" className="h-5 w-5" /> : null}
              </span>
            </button>
          );
        })}
      </div>
      {open === null ? null : picked ? (
        <form
          action={async (data) => {
            await removeWarning(data);
            setOpen(null);
          }}
          className="flex w-full flex-wrap items-center gap-3 border-t border-white/10 pt-4"
        >
          <input type="hidden" name="userId" value={userId} />
          <input type="hidden" name="at" value={picked.at} />
          <p className="min-w-0 flex-1 basis-60 text-sm text-paper/75">
            <strong className="text-paper">{picked.day}:</strong> {picked.note || "No reason written."}
          </p>
          <SubmitButton pendingLabel="Taking it back…" className={cn(small, "border border-white/20")}>
            Take it back
          </SubmitButton>
          <button type="button" onClick={() => setOpen(null)} className={cn(small, "text-paper/65")}>
            Keep it
          </button>
        </form>
      ) : (
        <form
          action={async (data) => {
            await giveWarning(data);
            setOpen(null);
          }}
          className="flex w-full flex-wrap items-end gap-3 border-t border-white/10 pt-4"
        >
          <input type="hidden" name="userId" value={userId} />
          <input type="hidden" name="seen" value={warnings.length} />
          <label className="min-w-0 flex-1 basis-60 text-sm text-paper/75">
            What happened? {firstName} will see this. You can leave it blank.
            <input
              name="note"
              maxLength={200}
              defaultValue={suggestion}
              placeholder="Didn't do this week's video"
              className="mt-2 w-full rounded-xl border border-white/15 bg-ink px-3 py-2.5 text-base text-paper"
            />
          </label>
          <SubmitButton pendingLabel="Sending…" className={cn(small, "bg-coral text-[#2a0a05]")}>
            Send warning {warnings.length + 1}
          </SubmitButton>
          <button type="button" onClick={() => setOpen(null)} className={cn(small, "text-paper/65")}>
            Cancel
          </button>
        </form>
      )}
    </>
  );
}
