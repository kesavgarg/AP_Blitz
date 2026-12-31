"use client";

import { useId, useState } from "react";

export type Bar = { label: string; detail?: string; value: number };

function niceTop(max: number) {
  if (max <= 4) return 4;
  const unit = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 5, 8, 10].map((n) => n * unit).find((n) => n >= max) ?? max;
}

const say = (n: number) => n.toLocaleString("en-US");

/** One number per week. Hover, tap or tab to a column to read it. */
export function WeekColumns({ title, note, unit, bars }: { title: string; note?: string; unit: string; bars: Bar[] }) {
  const id = useId();
  const [at, setAt] = useState<number | null>(null);
  const top = niceTop(Math.max(0, ...bars.map((bar) => bar.value)));
  const total = bars.reduce((sum, bar) => sum + bar.value, 0);
  const shown = at === null ? null : bars[at];

  return (
    <figure aria-labelledby={id} className="min-w-0 rounded-[1.8rem] bg-white/5 p-5 md:p-6">
      <figcaption id={id} className="font-display text-xl font-bold">
        {title}
      </figcaption>
      <p className="mt-1 min-h-5 text-sm text-paper/65" aria-live="polite">
        {shown ? (
          <>
            <strong className="text-paper">{say(shown.value)}</strong> in the week of {shown.detail ?? shown.label}
          </>
        ) : (
          (note ?? `${say(total)} in the last ${bars.length} weeks`)
        )}
      </p>
      <div className="mt-5 grid grid-cols-[auto_1fr] gap-x-2">
        <div aria-hidden="true" className="flex h-40 flex-col justify-between text-right text-xs tabular-nums text-paper/55">
          <span className="-translate-y-1/2">{say(top)}</span>
          <span>{say(top / 2)}</span>
          <span className="translate-y-1/2">0</span>
        </div>
        <div className="relative h-40" onPointerLeave={() => setAt(null)}>
          {[0, 50, 100].map((y) => (
            <span key={y} aria-hidden="true" className="absolute inset-x-0 h-px bg-white/12" style={{ top: `${y}%` }} />
          ))}
          <div className="absolute inset-0 flex">
            {bars.map((bar, i) => (
              <button
                key={bar.label}
                type="button"
                aria-label={`Week of ${bar.detail ?? bar.label}: ${say(bar.value)} ${unit}`}
                onPointerEnter={() => setAt(i)}
                onFocus={() => setAt(i)}
                onBlur={() => setAt(null)}
                onClick={() => setAt(i)}
                className="group flex h-full min-w-0 flex-1 items-end justify-center px-px"
              >
                <span
                  className="block w-full max-w-6 rounded-t-[4px] bg-[#e8762f] group-hover:brightness-125 group-focus-visible:brightness-125"
                  style={{ height: bar.value ? `max(3px, ${(bar.value / top) * 100}%)` : 0 }}
                />
              </button>
            ))}
          </div>
        </div>
        <span />
        <div aria-hidden="true" className="mt-2 flex justify-between text-xs text-paper/55">
          <span>{bars[0]?.label}</span>
          <span>{bars.at(-1)?.label}</span>
        </div>
      </div>
      <Table head={["Week of", title]} bars={bars} />
    </figure>
  );
}

/** Ranked bars with the number at the end of each one. */
export function RankedBars({ title, note, head, bars, empty }: { title: string; note?: string; head: string; bars: Bar[]; empty: string }) {
  const id = useId();
  const top = Math.max(1, ...bars.map((bar) => bar.value));
  return (
    <figure aria-labelledby={id} className="min-w-0 rounded-[1.8rem] bg-white/5 p-5 md:p-6">
      <figcaption id={id} className="font-display text-xl font-bold">
        {title}
      </figcaption>
      {note ? <p className="mt-1 text-sm text-paper/65">{note}</p> : null}
      {bars.length ? (
        <>
          <ol className="mt-5 space-y-3.5">
            {bars.map((bar, i) => (
              <li key={`${bar.label}-${i}`} title={`${bar.label}: ${say(bar.value)}`} className="group">
                <p className="truncate text-sm">
                  {bar.label}
                  {bar.detail ? <span className="text-paper/55"> {bar.detail}</span> : null}
                </p>
                <div className="mt-1 flex items-center gap-2.5">
                  <span className="h-3 rounded-r-[4px] bg-[#e8762f] group-hover:brightness-125" style={{ width: bar.value ? `max(3px, calc((100% - 4rem) * ${bar.value / top}))` : 0 }} />
                  <span className="text-sm font-semibold tabular-nums">{say(bar.value)}</span>
                </div>
              </li>
            ))}
          </ol>
          <Table head={[head, "Count"]} bars={bars} />
        </>
      ) : (
        <p className="mt-4 text-paper/60">{empty}</p>
      )}
    </figure>
  );
}

function Table({ head, bars }: { head: [string, string]; bars: Bar[] }) {
  return (
    <details className="mt-4 text-sm">
      <summary className="cursor-pointer text-paper/60 underline underline-offset-4">Show as a table</summary>
      <table className="mt-3 w-full text-left">
        <thead className="text-paper/60">
          <tr>
            <th className="py-1.5 font-medium">{head[0]}</th>
            <th className="py-1.5 text-right font-medium">{head[1]}</th>
          </tr>
        </thead>
        <tbody>
          {bars.map((bar, i) => (
            <tr key={i} className="border-t border-white/10">
              <td className="py-1.5 pr-4">{bar.label}</td>
              <td className="py-1.5 text-right tabular-nums">{say(bar.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
