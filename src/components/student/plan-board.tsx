"use client";

import Link from "next/link";
import { daysBetween, longDay } from "@/lib/exam-dates";
import { buildPlan } from "@/lib/study-plan";
import { useStored } from "@/lib/use-stored";
import { cn } from "@/lib/utils";

type Saved = { units: number; from: number; done: number[] };

function read(raw: string | null, fallback: Saved): Saved {
  if (!raw) return fallback;
  try {
    const value = JSON.parse(raw) as Partial<Saved>;
    const units = Math.min(20, Math.max(1, Number(value.units) || fallback.units));
    return {
      units,
      from: Math.min(units, Math.max(1, Number(value.from) || 1)),
      done: Array.isArray(value.done) ? value.done.filter((n) => Number.isInteger(n) && n >= 1 && n <= units) : [],
    };
  } catch {
    return fallback;
  }
}

const short = (day: string) => longDay(day, { month: "short", day: "numeric" });

export function PlanBoard({
  owner,
  startOpen,
  today,
  slug,
  name,
  color,
  ink,
  examDate,
  examLabel,
  defaultUnits,
  videos,
}: {
  owner: string;
  startOpen: boolean;
  today: string;
  slug: string;
  name: string;
  color: string;
  ink: string;
  examDate: string;
  examLabel: string;
  defaultUnits: number | null;
  videos: { id: string; title: string; unit: number | null }[];
}) {
  const [raw, save] = useStored(`apblitz-plan:${owner}:${slug}`);
  const plan = read(raw, { units: defaultUnits ?? 8, from: 1, done: [] });
  const set = (change: Partial<Saved>) => save(JSON.stringify({ ...plan, ...change }));
  const weeks = buildPlan({ today, exam: examDate, firstUnit: plan.from, lastUnit: plan.units });
  const finished = plan.done.length;
  const options = Array.from({ length: plan.units }, (_, i) => i + 1);

  function toggle(unit: number) {
    set({ done: plan.done.includes(unit) ? plan.done.filter((n) => n !== unit) : [...plan.done, unit].sort((a, b) => a - b) });
  }

  return (
    <details open={startOpen} className="group overflow-hidden rounded-[2rem] bg-white/5">
      <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-x-6 gap-y-2 p-6" style={{ backgroundColor: color, color: ink }}>
        <span>
          <span className="block font-display text-2xl font-bold leading-tight md:text-3xl">{name}</span>
          <span className="mt-1 block text-sm opacity-80">Exam {examLabel}</span>
        </span>
        <span className="text-sm font-semibold">
          {finished} of {plan.units} units done
        </span>
      </summary>

      <div className="p-5 md:p-7">
        <div className="flex flex-wrap items-end gap-4 text-sm">
          <label className="block">
            <span className="mb-1 block text-paper/65">Units in your class</span>
            <select
              value={plan.units}
              onChange={(e) => {
                const units = Number(e.target.value);
                set({ units, from: Math.min(plan.from, units), done: plan.done.filter((n) => n <= units) });
              }}
              className="rounded-xl border border-white/15 bg-black/50 px-3 py-2.5"
            >
              {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-paper/65">Start my plan at</span>
            <select value={plan.from} onChange={(e) => set({ from: Number(e.target.value) })} className="rounded-xl border border-white/15 bg-black/50 px-3 py-2.5">
              {options.map((n) => (
                <option key={n} value={n}>
                  Unit {n}
                </option>
              ))}
            </select>
          </label>
          {defaultUnits === null ? <p className="max-w-xs text-paper/65">Check how many units your teacher uses. We guessed 8.</p> : null}
        </div>

        {!weeks.length ? <p className="mt-6 text-paper/70">This exam is over. Nice work getting through it.</p> : null}
        <ol className="mt-6 space-y-2">
          {weeks.map((week, i) => {
            const now = daysBetween(week.start, today) >= 0 && daysBetween(today, week.end) >= 0;
            const complete = week.units.length > 0 && week.units.every((unit) => plan.done.includes(unit));
            const repeat = i > 0 && week.units.length === 1 && weeks[i - 1].units[0] === week.units[0];
            return (
              <li
                key={week.start}
                aria-current={now ? "date" : undefined}
                className={cn("grid gap-x-5 gap-y-2 rounded-2xl px-4 py-3.5 sm:grid-cols-[8.5rem_1fr]", now ? "bg-volt/14 ring-1 ring-volt/45" : "bg-white/4", complete && !now && "opacity-60")}
              >
                <p className="pt-0.5 text-sm">
                  <span className="font-semibold tabular-nums">
                    {short(week.start)} to {short(week.end)}
                  </span>
                  {now ? <span className="block font-semibold text-volt">This week</span> : null}
                </p>
                {week.kind === "review" ? (
                  <p className="font-medium">Practice tests and the units you&apos;re least sure about</p>
                ) : (
                  <div className="space-y-3">
                    {week.units.map((unit) => {
                      const done = plan.done.includes(unit);
                      const clips = videos.filter((video) => video.unit === unit);
                      return (
                        <div key={unit}>
                          <label className="inline-flex cursor-pointer items-center gap-3 font-semibold">
                            <input type="checkbox" checked={done} onChange={() => toggle(unit)} className="h-5 w-5 accent-[#ff914d]" />
                            <span className={done ? "line-through opacity-70" : undefined}>
                              Unit {unit}
                              {repeat ? ", keep going" : ""}
                            </span>
                          </label>
                          {clips.length && !repeat ? (
                            <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 pl-8 text-sm">
                              {clips.slice(0, 6).map((clip) => (
                                <li key={clip.id}>
                                  <Link href={`/videos/watch/${clip.id}`} className="text-paper/80 underline decoration-volt decoration-2 underline-offset-4 hover:text-paper">
                                    {clip.title}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        <p className="mt-5 text-sm text-paper/60">Your checkmarks are saved on this device only.</p>
      </div>
    </details>
  );
}
