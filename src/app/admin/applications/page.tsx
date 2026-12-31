import { formatStamp } from "@/lib/eastern";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { isFounder, requireAdmin } from "@/lib/auth";
import { GRADE_LABELS, getRoleByKey } from "@/lib/roles";
import { ApplicationStatus } from "@prisma/client";
import { ListFilter } from "@/components/ui/list-filter";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "Applications" };

const STATUSES: { key: ApplicationStatus; label: string }[] = [
  { key: "NEW", label: "New" },
  { key: "UNDER_REVIEW", label: "Under review" },
  { key: "WAITLISTED", label: "Waitlisted" },
  { key: "ACCEPTED", label: "Accepted" },
  { key: "REJECTED", label: "Not accepted" },
];

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const founder = isFounder(await requireAdmin());
  const { status: asked } = await searchParams;
  const status = STATUSES.find((row) => row.key === asked)?.key;
  const joiners = await prisma.application.findMany({
    where: { commitment: "ONE_TIME", status: "ACCEPTED", joinRequestedAt: { not: null } },
    orderBy: { joinRequestedAt: "desc" },
  });
  const apps = await prisma.application.findMany({
    where: status ? { status } : undefined,
    orderBy: { submittedAt: "desc" },
  });
  const blitzers = await prisma.user.findMany({
    where: { role: "BLITZER", isActive: true },
    orderBy: { createdAt: "desc" },
    select: { id: true, firstName: true, lastName: true, email: true, createdAt: true, highSchool: true },
  });
  const members = apps.filter((app) => app.commitment !== "ONE_TIME");
  const oneTimers = apps.filter((app) => app.commitment === "ONE_TIME");
  const acceptedMembers = members.filter((app) => app.status === "ACCEPTED").length;

  return (
    <div>
      <h1 className="font-display text-4xl">Applications</h1>
      <p className="mt-2 text-sm text-paper/60">
        Three separate lists. Blitzers are study accounts. They are not part of the accepted member count ({acceptedMembers}).
      </p>
      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        {[{ key: undefined, label: "All" }, ...STATUSES].map((row) => (
          <Link
            key={row.label}
            href={row.key ? `/admin/applications?status=${row.key}` : "/admin/applications"}
            aria-current={row.key === status ? "page" : undefined}
            className={cn("rounded-full px-4 py-2 font-semibold", row.key === status ? "bg-volt text-[#170a03]" : "bg-white/8 hover:bg-white/14")}
          >
            {row.label}
          </Link>
        ))}
      </div>
      <ListFilter within="applications" label="Search by name, school or ID" className="mt-4 max-w-md" />
      {joiners.length ? (
        <div className="mt-6 space-y-2">
          {joiners.map((joiner) => (
            <Link key={joiner.id} href={`/admin/applications/${joiner.id}`} className="block rounded-2xl border border-volt/40 bg-volt/10 px-4 py-3 text-sm">
              {joiner.firstName} {joiner.lastName} wants to join the team. Pick their team.
            </Link>
          ))}
        </div>
      ) : null}
      <div id="applications">
      <Section title="Members" note={`${acceptedMembers} accepted. This number does not include one timers or Blitzers.`} rows={members} />
      <Section title="One timers" note="One video, then they can ask to join a team. You can switch them to full time whenever you want." rows={oneTimers} canSwitch={founder} />
      <section className="mt-8">
        <h2 className="font-display text-2xl">Blitzers</h2>
        <p className="mt-1 text-sm text-paper/50">{blitzers.length} study accounts. Not part of the accepted member count.</p>
        <div className="mt-3 overflow-x-auto rounded-3xl border border-white/10">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-navy text-paper/60">
              <tr>
                {["Name", "Email", "School", "Joined"].map((heading) => (
                  <th key={heading} className="px-4 py-3 font-medium">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {blitzers.length === 0 ? (
                <tr>
                  <td className="px-4 py-8 text-paper/50" colSpan={4}>No Blitzers yet.</td>
                </tr>
              ) : null}
              {blitzers.map((person) => (
                <tr key={person.id} data-find={`${person.firstName} ${person.lastName} ${person.email} ${person.highSchool ?? ""}`} className="border-t border-white/10">
                  <td className="px-4 py-3">{person.firstName} {person.lastName}</td>
                  <td className="px-4 py-3">{person.email}</td>
                  <td className="px-4 py-3">{person.highSchool || "—"}</td>
                  <td className="px-4 py-3">{formatStamp(person.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      </div>
    </div>
  );
}

function Section({
  title,
  note,
  rows,
  canSwitch = false,
}: {
  title: string;
  note: string;
  rows: Array<{
    id: string;
    applicationId: string;
    firstName: string;
    lastName: string;
    gradeLevel: string;
    highSchool: string;
    commitment: string;
    videoLane: string;
    firstChoice: Parameters<typeof getRoleByKey>[0];
    status: string;
    submittedAt: Date;
  }>;
  canSwitch?: boolean;
}) {
  return (
    <section className="mt-8">
      <h2 className="font-display text-2xl">{title}</h2>
      <p className="mt-1 text-sm text-paper/50">{note}</p>
      <div className="mt-3 overflow-x-auto rounded-3xl border border-white/10">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-navy text-paper/60">
            <tr>
              {["ID", "Name", "Grade", "School", "Role", "Status", "Submitted"].map((heading) => (
                <th key={heading} className="px-4 py-3 font-medium">{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td className="px-4 py-8 text-paper/50" colSpan={7}>Nobody in this section yet.</td>
              </tr>
            ) : null}
            {rows.map((app) => (
              <tr key={app.id} data-find={`${app.applicationId} ${app.firstName} ${app.lastName} ${app.highSchool}`} className="border-t border-white/10">
                <td className="px-4 py-3">
                  <Link href={`/admin/applications/${app.id}`} className="text-volt">{app.applicationId}</Link>
                </td>
                <td className="px-4 py-3">{app.firstName} {app.lastName}</td>
                <td className="px-4 py-3">{GRADE_LABELS[app.gradeLevel]}</td>
                <td className="px-4 py-3">{app.highSchool}</td>
                <td className="px-4 py-3">
                  {app.commitment === "ONE_TIME"
                    ? "One video"
                    : app.videoLane === "BOTH"
                      ? "Video taker · educational + promotional"
                    : app.videoLane === "PROMOTIONAL"
                      ? "Promotional videos"
                      : app.videoLane === "EDUCATIONAL"
                        ? "Educational videos"
                        : getRoleByKey(app.firstChoice)?.name}
                  {canSwitch && app.status !== "REJECTED" ? (
                    <Link href={`/admin/applications/${app.id}#full-time`} className="block whitespace-nowrap font-semibold text-volt">
                      Make full time
                    </Link>
                  ) : null}
                </td>
                <td className="px-4 py-3">{STATUSES.find((row) => row.key === app.status)?.label ?? app.status}</td>
                <td className="px-4 py-3">{formatStamp(app.submittedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
