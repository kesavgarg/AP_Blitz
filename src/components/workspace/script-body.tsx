/** Script text set to be read aloud: section labels stand out from the lines under them. */
export function ScriptBody({ body }: { body: string }) {
  const blocks = body.trim().split(/\n{2,}/);
  if (!body.trim()) return <p className="text-sm text-ink/50">This script has no text yet.</p>;
  return (
    <div className="max-w-[62ch] space-y-5 text-[1.02rem] leading-relaxed text-ink">
      {blocks.map((block, i) => {
        const [first, ...rest] = block.split("\n");
        const label = /^[A-Z0-9 #&'’/()-]{2,40}:?$/.test(first.trim()) && rest.length > 0;
        return (
          <div key={i}>
            {label ? (
              <>
                <p className="font-display text-base font-bold text-volt">{first.trim().replace(/:$/, "")}</p>
                <p className="mt-1 whitespace-pre-wrap">{rest.join("\n")}</p>
              </>
            ) : (
              <p className="whitespace-pre-wrap">{block}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
