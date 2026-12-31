import Link from "next/link";
import { notFound } from "next/navigation";
import { isFounder, requireTeam } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isEducationalVideoTaker } from "@/lib/one-time";
import { acceptPublishedScript } from "@/actions/content";
import { sayTime, spokenSeconds } from "@/lib/script-time";
import { groupBySubject, shortTitle, unitLabel, unitOf } from "@/lib/script-order";
import { LiveRefresh } from "@/components/workspace/live-refresh";
import { ScriptBody } from "@/components/workspace/script-body";
import { SubmitButton } from "@/components/ui/submit-button";
import { Icon } from "@/components/ui/icon";
import { VelourButton } from "@/components/ui/velour-button";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "Pick a script" };

export default async function OpenScriptsPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string; taken?: string }>;
}) {
  const user = await requireTeam();
  const taker = await isEducationalVideoTaker(user.id, user.role, user.teams);
  if (!taker && !isFounder(user)) notFound();
  const { subject, taken } = await searchParams;
  const [scripts, holding] = await Promise.all([
    prisma.script.findMany({
      where: {
        status: "APPROVED",
        OR: [
          { contentItem: { video: { is: null } } },
          { contentItem: { video: { is: { creatorId: null } } } },
        ],
      },
      select: { id: true, title: true, body: true, apSubject: true, apUnit: true },
    }),
    prisma.video.count({ where: { creatorId: user.id, creatorStatus: { not: "done" }, contentItem: { script: { isNot: null } } } }),
  ]);

  const groups = groupBySubject(scripts);
  const current = groups.find((group) => group.subject === subject) ?? groups[0];
  const [next, ...later] = current?.items ?? [];

  return (
    <div className="mx-auto max-w-5xl">
      <LiveRefresh />
      <h1 className="font-display text-[2.05rem] leading-[1.05] text-ink md:text-5xl">
        Pick the <span className="text-volt">first one</span> and accept it.
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-ink/70">
        Accept it before you record, so nobody else films the same video. When the video is done, delete it from{" "}
        <Link href="/workspace/accepted" className="font-semibold text-ink underline decoration-volt decoration-2 underline-offset-4">
          Accepted{holding ? ` (${holding})` : ""}
        </Link>
        .
      </p>

      {taken ? (
        <p className="mt-5 rounded-2xl bg-coral/15 px-4 py-3 text-coral" role="status">
          Someone accepted that one just before you. Take the next one below.
        </p>
      ) : null}

      {groups.length ? (
        <nav data-stagger aria-label="Subjects" className="mt-7 flex flex-wrap gap-2">
          {groups.map((group) => {
            const active = group === current;
            return (
              <Link
                key={group.subject}
                href={`/workspace/open-scripts?subject=${encodeURIComponent(group.subject)}`}
                aria-current={active ? "page" : undefined}
                scroll={false}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-semibold",
                  active ? "bg-volt text-[#170a03]" : "bg-white text-ink/75",
                )}
              >
                {group.subject.replace(/^AP /, "")}
                <span className={active ? "ml-2 opacity-60" : "ml-2 text-ink/40"}>{group.items.length}</span>
              </Link>
            );
          })}
        </nav>
      ) : (
        <p className="mt-8 rounded-3xl bg-white p-8 text-ink/70">
          Every script is taken right now. New ones show up here as soon as they&apos;re published.
        </p>
      )}

      {next ? (
        <article className="glass mt-5 rounded-[2rem] p-6 md:p-8">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="min-w-0">
              <p className="text-ink/60">Record this one next</p>
              <h2 className="mt-1 font-display text-3xl leading-tight text-ink md:text-4xl">
                {unitOf(next) ? <span className="text-volt">{unitLabel(next)} </span> : null}
                {shortTitle(next)}
              </h2>
              {next.body.trim() ? <p className="mt-2 text-ink/60">About {sayTime(spokenSeconds(next.body))} to say</p> : null}
            </div>
            {taker ? (
              <form action={acceptPublishedScript}>
                <input type="hidden" name="id" value={next.id} />
                <VelourButton width={196} height={62} pendingLabel="Accepting…">
                  Accept this one
                </VelourButton>
              </form>
            ) : (
              <p className="max-w-xs text-sm text-ink/60">Video makers see an Accept button here.</p>
            )}
          </div>
          <div className="mt-6 border-t border-black/10 pt-6">
            <ScriptBody body={next.body} />
            <Link href={`/workspace/prompter/${next.id}`} className="mt-6 inline-flex items-center gap-2 rounded-full border border-black/10 px-4 py-2 text-sm font-semibold text-ink">
              <Icon name="camera" /> Try it on the teleprompter
            </Link>
          </div>
        </article>
      ) : null}

      {later.length ? (
        <section className="mt-9">
          <h2 className="font-display text-2xl text-ink">Later in {current.subject.replace(/^AP /, "")}</h2>
          <p className="mt-1 text-sm text-ink/60">These come after the one above. Leave them until it&apos;s taken.</p>
          <div data-stagger className="mt-3 divide-y divide-black/10 rounded-3xl bg-white px-5">
            {later.map((script) => (
              <details key={script.id} className="group py-1">
                <summary className="flex cursor-pointer items-center gap-4 py-3">
                  <span className="w-[5.75rem] shrink-0 whitespace-nowrap font-display text-lg font-bold text-ink/50">{unitLabel(script)}</span>
                  <span className="min-w-0 flex-1 truncate text-ink">{shortTitle(script)}</span>
                  <span className="shrink-0 text-sm text-ink/50 group-open:hidden">Read</span>
                  <span className="hidden shrink-0 text-sm text-ink/50 group-open:inline">Close</span>
                </summary>
                <div className="pb-6 pt-3 md:pl-[6.75rem]">
                  <ScriptBody body={script.body} />
                  {taker ? (
                    <form action={acceptPublishedScript} className="mt-5 flex flex-wrap items-center gap-3">
                      <input type="hidden" name="id" value={script.id} />
                      <SubmitButton
                        pendingLabel="Accepting…"
                        className="rounded-full border border-black/10 px-4 py-2 text-sm font-semibold text-ink"
                      >
                        Accept this out of order
                      </SubmitButton>
                      <span className="text-sm text-ink/60">{unitLabel(next)} should be recorded first.</span>
                    </form>
                  ) : null}
                </div>
              </details>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
