import { Icon } from "@/components/ui/icon";
import { formatStampDay } from "@/lib/eastern";
import { MAX_WARNINGS, type Warning } from "@/lib/warning-list";
import { getWarnings } from "@/lib/warnings";
import { cn } from "@/lib/utils";

/** What a member sees on their dashboard once Kesav checks a circle. Shows nothing until then. */
export async function WarningCard({ userId, className }: { userId: string; className?: string }) {
  const list: Warning[] = (await getWarnings([userId])).get(userId) ?? [];
  if (!list.length) return null;
  return (
    <section className={cn("rounded-[2rem] border-2 border-coral/60 bg-coral/12 p-6 md:p-7", className)}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-2xl text-ink">
          You have {list.length} of {MAX_WARNINGS} warnings
        </h2>
        <span aria-hidden="true" className="flex gap-2">
          {Array.from({ length: MAX_WARNINGS }, (_, i) => (
            <span
              key={i}
              className={cn("grid h-9 w-9 place-items-center rounded-full border-2", i < list.length ? "border-coral bg-coral text-[#2a0a05]" : "border-coral/45")}
            >
              {i < list.length ? <Icon name="check" className="h-5 w-5" /> : null}
            </span>
          ))}
        </span>
      </div>
      <ul className="mt-3 space-y-1.5 text-ink/80">
        {list.map((row) => (
          <li key={row.at}>
            <span className="font-semibold text-ink">{formatStampDay(new Date(row.at))}:</span> {row.note || "You didn't do your video."}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-ink/65">You get one when a video doesn&apos;t get done. Message Kesav if something came up.</p>
    </section>
  );
}
