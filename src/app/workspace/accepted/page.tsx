import Link from "next/link";
import { notFound } from "next/navigation";
import { isFounder, requireTeam } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isEducationalVideoTaker } from "@/lib/one-time";
import { finishAcceptedScript, returnAcceptedScript, submitRawVideo } from "@/actions/content";
import { sayTime, spokenSeconds } from "@/lib/script-time";
import { shortTitle, unitLabel, unitOf } from "@/lib/script-order";
import { ScriptBody } from "@/components/workspace/script-body";
import { ConfirmSubmit } from "@/components/ui/confirm-submit";
import { SubmitButton } from "@/components/ui/submit-button";
import { Icon } from "@/components/ui/icon";
import { VelourButton } from "@/components/ui/velour-button";

export const dynamic = "force-dynamic";

function remaining(deadline: Date | null) {
  if (!deadline) return { text: "One week to finish", late: false };
  const days = Math.ceil((deadline.getTime() - Date.now()) / 86_400_000);
  if (days <= 0) return { text: "Past the one-week mark", late: true };
  return { text: days === 1 ? "1 day left" : `${days} days left`, late: days <= 2 };
}

export const metadata = { title: "Accepted scripts" };

export default async function AcceptedScriptsPage({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  const user = await requireTeam();
  const taker = await isEducationalVideoTaker(user.id, user.role, user.teams);
  const founder = isFounder(user);
  if (!taker && !founder) notFound();
  const { done } = await searchParams;
  const videos = await prisma.video.findMany({
    where: {
      creatorId: founder ? { not: null } : user.id,
      creatorStatus: { not: "done" },
      ...(founder ? { contentItem: { script: { status: { not: "COMPLETED" } } } } : {}),
    },
    include: { contentItem: { include: { script: true } } },
    orderBy: { assignedAt: "asc" },
  });
  const creators = founder
    ? await prisma.user.findMany({
        where: { id: { in: videos.map((video) => video.creatorId).filter((id): id is string => Boolean(id)) } },
        select: { id: true, firstName: true, lastName: true },
      })
    : [];
  const creatorName = new Map(creators.map((creator) => [creator.id, `${creator.firstName} ${creator.lastName}`]));

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-display text-[2.05rem] leading-[1.05] text-ink md:text-5xl">
        {founder ? "Accepted scripts" : "Record these"}
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-ink/70">
        {founder
          ? "Every script someone is working on, oldest first."
          : "Oldest first. When a video is finished and sent, delete it from this list."}
      </p>

      {done ? (
        <p className="mt-5 rounded-2xl bg-volt/15 px-4 py-3 text-ink" role="status">
          Nice work. That one is off your list.
        </p>
      ) : null}

      {!videos.length ? (
        <div className="glass mt-7 rounded-[2rem] p-8">
          <p className="font-display text-2xl text-ink">Nothing to record right now.</p>
          {taker ? (
            <div className="mt-5">
              <VelourButton href="/workspace/open-scripts" width={190} height={58}>
                Pick a script
              </VelourButton>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="mt-7 space-y-4">
        {videos.map((video, index) => {
          const item = video.contentItem;
          const time = remaining(item.deadline);
          const script = item.script;
          return (
            <details key={video.id} open={index === 0} className="group rounded-[1.8rem] bg-white p-5 md:p-7">
              <summary className="flex cursor-pointer flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <span className="min-w-0">
                  <span className="font-display text-2xl font-bold leading-tight text-ink md:text-3xl">
                    {script && unitOf(script) ? <span className="text-volt">{unitLabel(script)} </span> : null}
                    {script ? shortTitle(script) : item.title}
                  </span>
                  <span className="mt-1 block text-sm text-ink/60">
                    {[item.apSubject, founder && video.creatorId ? (creatorName.get(video.creatorId) ?? "A video maker") : null, script?.body.trim() ? `about ${sayTime(spokenSeconds(script.body))} to say` : null]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                </span>
                <span className={time.late ? "text-sm font-semibold text-coral" : "text-sm text-ink/60"}>{time.text}</span>
              </summary>

              <div className="mt-6 border-t border-black/10 pt-6">
                {script ? (
                  <Link href={`/workspace/prompter/${script.id}`} className="mb-6 inline-flex items-center gap-2 rounded-full border border-black/10 px-4 py-2 text-sm font-semibold text-ink">
                    <Icon name="camera" /> Open the teleprompter
                  </Link>
                ) : null}
                {script ? <ScriptBody body={script.body} /> : <p className="text-ink/60">The script for this was deleted.</p>}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-black/10 pt-6">
                <form action={finishAcceptedScript}>
                  <input type="hidden" name="id" value={video.id} />
                  <ConfirmSubmit
                    className="velour"
                    note="Is the video finished and sent?"
                    confirmLabel="Yes, delete it from my list"
                  >
                    I finished it, delete it
                  </ConfirmSubmit>
                </form>
                {script?.status === "ASSIGNED" && !video.rawFileId ? (
                  <form action={returnAcceptedScript}>
                    <input type="hidden" name="id" value={video.id} />
                    <ConfirmSubmit
                      className="rounded-full border border-black/10 px-4 py-2.5 text-sm font-semibold text-ink/75"
                      note="It goes back on the open list for anyone."
                      confirmLabel="Put it back"
                    >
                      I took the wrong one
                    </ConfirmSubmit>
                  </form>
                ) : null}
              </div>

              <details className="mt-5">
                <summary className="cursor-pointer text-sm text-ink/60 underline underline-offset-4">
                  {video.rawFileId ? "You uploaded a file. Replace it" : "Upload the video file here"}
                </summary>
                <form action={submitRawVideo} className="mt-3 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="id" value={video.id} />
                  <input type="file" name="file" accept="video/*" required aria-label="Video file" className="max-w-full text-sm" />
                  <input name="notes" placeholder="Notes" aria-label="Notes" className="rounded-xl border border-black/10 px-3 py-2 text-sm" />
                  <SubmitButton pendingLabel="Uploading…" className="rounded-full bg-ink px-4 py-2 text-sm text-paper">
                    Upload
                  </SubmitButton>
                </form>
              </details>
            </details>
          );
        })}
      </div>
      {videos.length && taker ? (
        <Link href="/workspace/open-scripts" className="mt-7 inline-block text-ink/70 underline decoration-volt decoration-2 underline-offset-4">
          Pick another script
        </Link>
      ) : null}
    </div>
  );
}
