import { scriptBlocks } from "@/lib/script-time";

/** Script text set to be read aloud: section labels stand out from the lines under them. */
export function ScriptBody({ body }: { body: string }) {
  if (!body.trim()) return <p className="text-sm text-ink/50">This script has no text yet.</p>;
  return (
    <div className="max-w-[62ch] space-y-5 text-[1.02rem] leading-relaxed text-ink">
      {scriptBlocks(body).map((block, i) => (
        <div key={i}>
          {block.label ? <p className="font-display text-base font-bold text-volt">{block.label}</p> : null}
          <p className={block.label ? "mt-1 whitespace-pre-wrap" : "whitespace-pre-wrap"}>{block.text}</p>
        </div>
      ))}
    </div>
  );
}
