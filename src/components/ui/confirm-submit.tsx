"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";

/** A submit button that asks once more before it does anything. */
export function ConfirmSubmit({
  children,
  confirmLabel,
  note,
  className,
}: {
  children: React.ReactNode;
  confirmLabel: string;
  note?: string;
  className?: string;
}) {
  const [asking, setAsking] = useState(false);
  const { pending } = useFormStatus();
  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className={className}>
        {children}
      </button>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2" role="alert">
      {note ? <span className="text-sm text-ink/70">{note}</span> : null}
      <button disabled={pending} className={cn("rounded-full bg-coral px-4 py-2 text-sm font-semibold text-[#1a0d07]")}>
        {pending ? "Working…" : confirmLabel}
      </button>
      <button type="button" onClick={() => setAsking(false)} className="rounded-full px-3 py-2 text-sm text-ink/60">
        Keep it
      </button>
    </span>
  );
}
