import Link from "next/link";
import { redirect } from "next/navigation";
import { canWriteScripts, isFounder, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/utils";
import { workspaceForTeam } from "@/lib/rbac";
import { isEducationalVideoTaker, isOneTimeMember, isPromotionalMember } from "@/lib/one-time";
import { fullTitle } from "@/lib/script-order";
import { VelourButton } from "@/components/ui/velour-button";
import { WarningCard } from "@/components/workspace/warning-card";

export const metadata = { title: "Workspace" };

export default async function WorkspaceHome() {
  const user = await requireUser();
  if (await isOneTimeMember(user.id, user.role)) redirect("/workspace/about");
  const founder = isFounder(user);
  const [educational, promotional] = await Promise.all([
    isEducationalVideoTaker(user.id, user.role, user.teams),
    isPromotionalMember(user.id, user.role),
  ]);
  const writes = canWriteScripts(user);

  const [tasks, announcements, accepted, scriptCounts, finished] = await Promise.all([
    prisma.task.findMany({
      where: { assigneeId: user.id, status: { not: "COMPLETED" } },
      orderBy: { deadline: "asc" },
      take: 5,
    }),
    prisma.announcement.findMany({
      where: { archivedAt: null, audience: { not: "BLITZERS" } },
      orderBy: { createdAt: "desc" },
      take: 3,
    }),
    educational
      ? prisma.video.findMany({
          where: { creatorId: user.id, creatorStatus: { not: "done" }, contentItem: { script: { isNot: null } } },
          orderBy: { assignedAt: "asc" },
          include: { contentItem: { include: { script: { select: { title: true, apUnit: true } } } } },
        })
      : [],
    prisma.script.groupBy({ by: ["status"], _count: true }),
    educational ? prisma.video.count({ where: { creatorId: user.id, creatorStatus: "done" } }) : 0,
  ]);
  const count = (...keys: string[]) =>
    scriptCounts.filter((row) => keys.includes(row.status)).reduce((sum, row) => sum + row._count, 0);
  const open = count("APPROVED");
  const drafts = count("DRAFT", "SUBMITTED", "NEEDS_REVISION");
  const taken = count("ASSIGNED");
  const next = accepted[0];
  const nextScript = next?.contentItem.script;

  // One clear next step, picked from what this person does.
  const step = nextScript
    ? {
        title: `Record ${fullTitle(nextScript)}`,
        body:
          accepted.length > 1
            ? `You accepted this one first. ${accepted.length - 1} more after it.`
            : "You accepted this one. Delete it from your list when it's done.",
        href: "/workspace/accepted",
        cta: "Open the script",
      }
    : educational
      ? open
        ? {
            title: "Pick your next script",
            body: `${open} ${open === 1 ? "script is" : "scripts are"} open. Take the first one in your subject and accept it.`,
            href: "/workspace/open-scripts",
            cta: "Pick a script",
          }
        : {
            title: "You're all caught up",
            body: "Every script is taken right now. New ones show up in Scripts.",
            href: "/workspace/how-to-record",
            cta: "How to record",
          }
      : writes
        ? {
            title: open ? `${open} ${open === 1 ? "script is" : "scripts are"} waiting for a maker` : "The open list is empty",
            body: `${drafts} in draft, ${taken} being recorded.`,
            href: "/workspace/scripts",
            cta: "Open Scripts",
          }
        : promotional
          ? { title: "Pick a trend to film", body: "Take one before you record it.", href: "/workspace/trends", cta: "Open Trends" }
          : {
              title: tasks.length ? `Up next: ${tasks[0].title}` : "Nothing assigned right now",
              body: tasks[0]?.deadline ? `Due ${formatDateTime(tasks[0].deadline)}` : "New work shows up in My Tasks.",
              href: user.teams[0] ? workspaceForTeam(user.teams[0].key) : "/workspace/tasks",
              cta: "Open my work",
            };

  return (
    <div data-stagger className="mx-auto max-w-5xl">
      <h1 className="font-display text-[2.05rem] leading-[1.05] text-ink md:text-5xl">Hey {user.firstName}.</h1>
      {finished ? (
        <p className="mt-2 text-lg text-ink/70">
          You&apos;ve finished <strong className="text-volt">{finished} {finished === 1 ? "video" : "videos"}</strong> for AP Blitz.
        </p>
      ) : null}

      {founder ? null : <WarningCard userId={user.id} className="mt-7" />}

      <section className="glass mt-7 flex flex-wrap items-center justify-between gap-6 rounded-[2.2rem] p-7 md:p-10">
        <div className="min-w-0 max-w-xl">
          <h2 className="font-display text-3xl leading-tight text-ink md:text-4xl">{step.title}</h2>
          <p className="mt-2 text-lg text-ink/70">{step.body}</p>
        </div>
        <VelourButton href={step.href} width={204} height={64}>
          {step.cta}
        </VelourButton>
      </section>

      {user.mustChangePassword ? (
        <p className="mt-4 rounded-3xl bg-volt/15 px-6 py-4 text-ink">
          You&apos;re still on the password we emailed you.{" "}
          <Link href="/workspace/profile" className="font-semibold underline decoration-volt decoration-2 underline-offset-4">
            Choose your own
          </Link>
        </p>
      ) : null}

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <section>
          <h2 className="font-display text-2xl text-ink">Announcements</h2>
          <div className="mt-3 divide-y divide-black/10">
            {announcements.map((item) => (
              <article key={item.id} className="py-4">
                <h3 className="font-semibold text-ink">{item.title}</h3>
                <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-ink/70">{item.body}</p>
              </article>
            ))}
            {!announcements.length ? <p className="py-4 text-ink/60">Nothing new. Check the Messages group chat too.</p> : null}
          </div>
        </section>
        {!founder ? (
          <section>
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-display text-2xl text-ink">Your tasks</h2>
              <Link href="/workspace/tasks" className="text-sm text-ink/65 underline underline-offset-4">
                See all
              </Link>
            </div>
            <div className="mt-3 divide-y divide-black/10">
              {tasks.map((task) => (
                <div key={task.id} className="flex items-baseline justify-between gap-4 py-4">
                  <p className="font-semibold text-ink">{task.title}</p>
                  {task.deadline ? <p className="shrink-0 text-sm text-ink/60">{formatDateTime(task.deadline)}</p> : null}
                </div>
              ))}
              {!tasks.length ? <p className="py-4 text-ink/60">Nothing assigned to you.</p> : null}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
