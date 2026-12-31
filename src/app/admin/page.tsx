import { formatStampDay } from "@/lib/eastern";
import Link from "next/link";
import { isFounder, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { remindMaker } from "@/actions/remind";
import { SubmitButton } from "@/components/ui/submit-button";
import { getRoleByKey } from "@/lib/roles";
import { shortTitle, unitLabel, unitOf } from "@/lib/script-order";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin" };

const REMINDER: Record<string, string> = {
  sent: "Reminder sent. They'll see it in their alerts.",
  already: "They already got a reminder for that one today.",
  gone: "That script isn't being recorded anymore.",
};

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ reminder?: string }> }) {
  const user = await requireAdmin();
  const { reminder } = await searchParams;
  const now = new Date().getTime();
  const founder = isFounder(user);
  const oneTimeAccepted = await prisma.application.findMany({
    where: { commitment: "ONE_TIME", status: "ACCEPTED", acceptedUserId: { not: null } },
    select: { acceptedUserId: true },
  });
  const oneTimeIds = oneTimeAccepted.map((row) => row.acceptedUserId).filter((id): id is string => Boolean(id));
  const [members, oneTimers, blitzers, waiting, waitingCount, openScripts, recording] = await Promise.all([
    prisma.user.count({ where: { isActive: true, role: { in: ["MEMBER", "TEAM_ADMIN"] }, id: { notIn: oneTimeIds } } }),
    prisma.user.count({ where: { isActive: true, id: { in: oneTimeIds } } }),
    prisma.user.count({ where: { isActive: true, role: "BLITZER" } }),
    prisma.application.findMany({
      where: { status: { in: ["NEW", "UNDER_REVIEW"] } },
      orderBy: { submittedAt: "asc" },
      take: 8,
    }),
    prisma.application.count({ where: { status: { in: ["NEW", "UNDER_REVIEW"] } } }),
    prisma.script.count({ where: { status: "APPROVED" } }),
    prisma.video.findMany({
      where: { creatorId: { not: null }, creatorStatus: { not: "done" }, contentItem: { script: { is: { status: "ASSIGNED" } } } },
      orderBy: { assignedAt: "asc" },
      include: { contentItem: { include: { script: { select: { title: true, apUnit: true, apSubject: true } } } } },
    }),
  ]);
  const makers = await prisma.user.findMany({
    where: { id: { in: recording.map((video) => video.creatorId!) } },
    select: { id: true, firstName: true, lastName: true },
  });
  const makerName = new Map(makers.map((maker) => [maker.id, `${maker.firstName} ${maker.lastName}`]));
  const teamHref = founder ? "/admin/team" : "/admin/applications";

  return (
    <div>
      <h1 className="font-display text-[2.05rem] leading-[1.05] md:text-5xl">
        {waitingCount
          ? `${waitingCount} ${waitingCount === 1 ? "person is" : "people are"} waiting on you.`
          : `All caught up, ${user.firstName}.`}
      </h1>
      {reminder && REMINDER[reminder] ? (
        <p role="status" className="mt-5 rounded-2xl bg-volt/15 px-4 py-3">{REMINDER[reminder]}</p>
      ) : null}

      <div data-stagger className="mt-9 grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <section className="glass rounded-[2rem] p-6 md:p-8">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-2xl">New applications</h2>
            <Link href="/admin/applications" className="text-sm text-volt">
              See all
            </Link>
          </div>
          <div className="mt-3 divide-y divide-white/10">
            {waiting.map((app) => (
              <Link
                key={app.id}
                href={`/admin/applications/${app.id}`}
                className="group flex items-center justify-between gap-4 py-4"
              >
                <span className="min-w-0">
                  <span className="block truncate text-lg font-semibold">
                    {app.firstName} {app.lastName}
                  </span>
                  <span className="block truncate text-sm text-paper/60">
                    {app.commitment === "ONE_TIME" ? "One video" : getRoleByKey(app.firstChoice)?.name}, {formatStampDay(app.submittedAt)}
                  </span>
                </span>
                <span className="velour !py-2.5 !text-sm">Review</span>
              </Link>
            ))}
            {!waiting.length ? <p className="py-4 text-paper/60">Nobody new. Applications show up here as soon as they&apos;re sent.</p> : null}
          </div>
        </section>

        <section className="rounded-[2rem] border border-white/10 bg-navy p-6 md:p-8">
          <h2 className="font-display text-2xl">Being recorded</h2>
          <div className="mt-3 divide-y divide-white/10">
            {recording.slice(0, 8).map((video) => {
              const script = video.contentItem.script!;
              const late = video.contentItem.deadline ? Math.floor((now - video.contentItem.deadline.getTime()) / 86_400_000) : -1;
              return (
                <div key={video.id} className="flex items-center justify-between gap-4 py-4">
                 <div className="min-w-0">
                  <p className="font-semibold">
                    {unitOf(script) ? <span className="text-volt">{unitLabel(script)} </span> : null}
                    {shortTitle(script)}
                  </p>
                  <p className="text-sm text-paper/60">
                    {makerName.get(video.creatorId!) ?? "A video maker"}
                    {video.assignedAt ? `, since ${formatStampDay(video.assignedAt)}` : ""}
                  </p>
                  {late >= 0 ? <p className="text-sm font-semibold text-coral">{late ? `${late} ${late === 1 ? "day" : "days"} late` : "Due now"}</p> : null}
                 </div>
                 {late >= 0 ? (
                  <form action={remindMaker}>
                    <input type="hidden" name="id" value={video.id} />
                    <SubmitButton pendingLabel="Sending…" className="rounded-full border border-white/20 px-4 py-2 text-sm font-semibold">
                      Remind
                    </SubmitButton>
                  </form>
                 ) : null}
                </div>
              );
            })}
            {!recording.length ? <p className="py-4 text-paper/60">No accepted scripts right now.</p> : null}
          </div>
          {founder ? (
            <Link href="/workspace/scripts" className="mt-2 inline-block text-sm text-volt">
              {openScripts} open {openScripts === 1 ? "script" : "scripts"}
            </Link>
          ) : null}
        </section>
      </div>

      <dl data-stagger className="mt-10 grid grid-cols-3 gap-4 border-t border-white/10 pt-7">
        <Stat n={members} label="On the team" href={teamHref} />
        <Stat n={oneTimers} label="Making one video" href={teamHref} />
        <Stat n={blitzers} label="Student accounts" href={teamHref} />
      </dl>
    </div>
  );
}

function Stat({ n, label, href }: { n: number; label: string; href: string }) {
  return (
    <Link href={href} className="block">
      <dd className="font-display text-4xl font-bold md:text-5xl">{n}</dd>
      <dt className="mt-1 text-paper/60">{label}</dt>
    </Link>
  );
}
