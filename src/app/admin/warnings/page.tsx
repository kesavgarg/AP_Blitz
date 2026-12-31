import { WarningCircles } from "@/components/admin/warning-circles";
import { ListFilter } from "@/components/ui/list-filter";
import { requireFounder } from "@/lib/auth";
import { formatStampDay } from "@/lib/eastern";
import { prisma } from "@/lib/prisma";
import { isActiveTeamKey } from "@/lib/roles";
import { fullTitle } from "@/lib/script-order";
import { getWarnings } from "@/lib/warnings";

export const dynamic = "force-dynamic";

export const metadata = { title: "Warnings" };

export default async function WarningsPage() {
  await requireFounder();
  const now = new Date().getTime();
  const [people, videos] = await Promise.all([
    prisma.user.findMany({
      where: { isActive: true, role: { in: ["MEMBER", "TEAM_ADMIN"] } },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
      select: {
        id: true,
        firstName: true,
        lastName: true,
        imageUrl: true,
        memberships: { select: { team: { select: { key: true, name: true } } } },
        acceptedApp: { select: { commitment: true, photoUrl: true } },
      },
    }),
    prisma.video.findMany({
      where: { creatorId: { not: null }, creatorStatus: { not: "done" }, contentItem: { script: { is: { status: "ASSIGNED" } } } },
      orderBy: { assignedAt: "asc" },
      select: { creatorId: true, contentItem: { select: { deadline: true, script: { select: { title: true, apUnit: true } } } } },
    }),
  ]);
  const warnings = await getWarnings(people.map((person) => person.id));

  const rows = people
    .map((person) => {
      const theirs = videos
        .filter((video) => video.creatorId === person.id)
        .map((video) => ({
          title: fullTitle(video.contentItem.script!),
          late: video.contentItem.deadline ? Math.floor((now - video.contentItem.deadline.getTime()) / 86_400_000) : -1,
        }))
        .sort((a, b) => b.late - a.late);
      const roles = person.memberships.filter((m) => isActiveTeamKey(m.team.key)).map((m) => m.team.name);
      return {
        ...person,
        job: person.acceptedApp?.commitment === "ONE_TIME" ? "One video" : roles.join(", ") || "No role yet",
        photo: person.acceptedApp?.photoUrl || person.imageUrl || "",
        video: theirs[0],
        list: warnings.get(person.id) ?? [],
      };
    })
    // Late videos first, so the people to look at are at the top.
    .sort((a, b) => Math.max(b.video?.late ?? -1, 0) - Math.max(a.video?.late ?? -1, 0));

  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-4xl md:text-6xl">Warnings</h1>
      <p className="mt-3 max-w-2xl text-paper/70">
        Press a circle when someone doesn&apos;t do their video. They get an alert, and it stays on their dashboard. Only you can
        check or uncheck these.
      </p>
      <ListFilter within="warnings" label="Search by name or role" className="mt-6 max-w-md" />
      <ul id="warnings" className="mt-6 space-y-2">
        {rows.map((row) => (
          <li
            key={row.id}
            data-find={`${row.firstName} ${row.lastName} ${row.job}`}
            className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-3xl border border-white/10 bg-navy px-4 py-3 [&[hidden]]:hidden"
          >
            {row.photo ? (
              // Stored on our file route; the founder session loads it.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={row.photo} alt="" loading="lazy" className="h-11 w-11 rounded-full object-cover" />
            ) : (
              <span aria-hidden="true" className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-sm font-semibold">
                {`${row.firstName[0] ?? ""}${row.lastName[0] ?? ""}`.toUpperCase()}
              </span>
            )}
            <div className="min-w-0 flex-1 basis-44">
              <p className="font-semibold">
                {row.firstName} {row.lastName}
              </p>
              <p className="text-sm text-paper/60">{row.job}</p>
              {row.video ? (
                <p className={row.video.late >= 0 ? "text-sm font-semibold text-coral" : "text-sm text-paper/60"}>
                  {row.video.title}
                  {row.video.late > 0 ? `, ${row.video.late} ${row.video.late === 1 ? "day" : "days"} late` : row.video.late === 0 ? ", due now" : ", recording"}
                </p>
              ) : null}
            </div>
            <WarningCircles
              userId={row.id}
              firstName={row.firstName}
              warnings={row.list.map((w) => ({ ...w, day: formatStampDay(new Date(w.at)) }))}
              suggestion={row.video && row.video.late > 0 ? `Didn't finish ${row.video.title} on time` : ""}
            />
          </li>
        ))}
        {!rows.length ? <li className="text-paper/60">Nobody is on the team yet.</li> : null}
      </ul>
    </div>
  );
}
