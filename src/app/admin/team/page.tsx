import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireFounder } from "@/lib/auth";
import { viewAsMember } from "@/actions/view-as";
import { addMemberToTeam, placeOneTimeMember, setVideoLanes } from "@/actions/admin";
import { GRADE_LABELS, isActiveTeamKey, ROLES } from "@/lib/roles";
import { AddMemberForm } from "@/components/admin/add-member-form";
import { RolePicker } from "@/components/admin/role-picker";
import { getWarnings } from "@/lib/warnings";
import { MemberEditForm } from "@/components/admin/member-edit-form";
import { PasswordForm } from "@/components/admin/password-form";
import { SubmitButton } from "@/components/ui/submit-button";
import { ListFilter } from "@/components/ui/list-filter";
import { KickButton, RemoveRoleButton } from "@/components/admin/kick-button";
import type { Prisma } from "@prisma/client";

const memberInclude = {
  memberships: { include: { team: true } },
  acceptedApp: { select: { id: true, applicationId: true, videoLane: true, commitment: true, photoUrl: true } },
} satisfies Prisma.UserInclude;

type Person = Prisma.UserGetPayload<{ include: typeof memberInclude }>;

export const metadata = { title: "Team" };

export default async function AdminTeamPage() {
  await requireFounder();
  const seoTeam = await prisma.team.findUnique({ where: { key: "SEO" }, select: { id: true } });
  if (seoTeam) {
    await prisma.teamMembership.deleteMany({ where: { team: { key: "SEO" } } });
    await prisma.messageChannel.deleteMany({ where: { key: "SEO" } });
    await prisma.contentItem.updateMany({ where: { teamId: seoTeam.id }, data: { teamId: null } });
    await prisma.calendarEvent.updateMany({ where: { teamId: seoTeam.id }, data: { teamId: null } });
    await prisma.meeting.updateMany({ where: { teamId: seoTeam.id }, data: { teamId: null } });
    await prisma.dailyLog.updateMany({ where: { teamId: seoTeam.id }, data: { teamId: null } });
    await prisma.designRequest.updateMany({ where: { teamId: seoTeam.id }, data: { teamId: null } });
    await prisma.team.delete({ where: { id: seoTeam.id } }).catch(() => undefined);
  }
  const users = await prisma.user.findMany({
    where: { isActive: true },
    include: memberInclude,
    orderBy: { firstName: "asc" },
  });
  const members = users.filter((u) => u.role !== "BLITZER");
  const blitzers = users.filter((u) => u.role === "BLITZER");
  const warnings = await getWarnings(members.map((u) => u.id));

  return (
    <div className="max-w-5xl">
      <h1 className="font-display text-4xl md:text-6xl">Team</h1>
      <p className="mt-2 text-sm text-paper/60">
        Open anyone to see and change their details, roles and videos. Only you can change these.
      </p>
      <div className="mt-4 flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-white/10 px-3 py-1">{members.length} club members</span>
        <span className="rounded-full bg-white/10 px-3 py-1">{blitzers.length} {blitzers.length === 1 ? "Blitzer" : "Blitzers"}</span>
      </div>

      <details className="group mt-6 rounded-[2rem] border border-white/10 bg-navy">
        <summary className="flex cursor-pointer items-center justify-between px-6 py-5 font-display text-2xl font-bold">
          Add someone to the team
          <span aria-hidden="true" className="text-volt transition group-open:rotate-45">+</span>
        </summary>
        <div className="px-6 pb-7">
          <AddMemberForm roles={ROLES.filter((r) => isActiveTeamKey(r.key)).map((r) => ({ key: r.key, name: r.name }))} />
        </div>
      </details>

      <ListFilter within="people" label="Search by name, email or role" className="mt-6 max-w-md" />
      <div id="people">
        <PeopleSection title="Club members" people={members} warnings={warnings} />
        <PeopleSection title="Blitzers" people={blitzers} />
      </div>
    </div>
  );
}

function videoLanes(u: Person) {
  const app = u.acceptedApp;
  const onVideo = u.memberships.some((m) => m.team.key === "VIDEO_CREATOR");
  const lane = app?.videoLane ?? "";
  const oneTime = app?.commitment === "ONE_TIME";
  return {
    oneTime,
    educational: !oneTime && (lane === "EDUCATIONAL" || lane === "BOTH" || (lane === "" && onVideo)),
    promotional: !oneTime && (lane === "PROMOTIONAL" || lane === "BOTH"),
    canSetPromo: Boolean(app),
  };
}

function initials(u: Person) {
  return `${u.firstName[0] ?? ""}${u.lastName[0] ?? ""}`.toUpperCase();
}

function PeopleSection({ title, people, warnings }: { title: string; people: Person[]; warnings?: Map<string, unknown[]> }) {
  return (
    <section data-find-group className="mt-10">
      <h2 className="font-display text-2xl">
        {title} <span className="text-base text-paper/40">{people.length}</span>
      </h2>
      <div data-stagger className="mt-4 space-y-2">
        {people.length === 0 ? <p className="text-sm text-paper/40">Nobody here yet.</p> : null}
        {people.map((u) => (
          <PersonCard key={u.id} u={u} warned={warnings?.get(u.id)?.length ?? 0} />
        ))}
      </div>
    </section>
  );
}

function Chip({ children, tone = "plain" }: { children: React.ReactNode; tone?: "plain" | "volt" | "violet" | "coral" }) {
  const tones = {
    plain: "bg-white/10 text-paper/80",
    volt: "bg-volt/15 text-volt",
    violet: "bg-violet/20 text-violet",
    coral: "bg-coral/15 text-coral",
  };
  return <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${tones[tone]}`}>{children}</span>;
}

function PersonCard({ u, warned }: { u: Person; warned: number }) {
  const roles = u.memberships.filter((m) => isActiveTeamKey(m.team.key));
  const lanes = videoLanes(u);
  const founder = u.role === "FOUNDER";
  const photo = u.acceptedApp?.photoUrl || u.imageUrl || "";
  const missingRoles = ROLES.filter((r) => isActiveTeamKey(r.key) && !u.memberships.some((m) => m.team.key === r.key));

  return (
    <details
      data-find={`${u.firstName} ${u.lastName} ${u.email} ${roles.map((m) => m.team.name).join(" ")}`}
      className="group rounded-3xl border border-white/10 bg-navy open:border-volt/30"
    >
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 px-4 py-3">
        {photo ? (
          // Stored on our file route; the founder session loads it.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" className="h-10 w-10 rounded-full object-cover" />
        ) : (
          <span className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-sm font-semibold">{initials(u)}</span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">
            {u.firstName} {u.lastName}
          </span>
          <span className="block truncate text-xs text-paper/50">{u.email}</span>
        </span>
        <span className="flex flex-wrap gap-1">
          {founder ? <Chip tone="volt">Founder</Chip> : u.role === "TEAM_ADMIN" ? <Chip tone="volt">Team admin</Chip> : null}
          {roles.map((m) => (
            <Chip key={m.id}>{m.team.name}</Chip>
          ))}
          {lanes.oneTime ? <Chip tone="coral">One video</Chip> : null}
          {lanes.educational ? <Chip tone="violet">Educational</Chip> : null}
          {lanes.promotional ? <Chip tone="violet">Promotional</Chip> : null}
          {warned ? <Chip tone="coral">{warned} {warned === 1 ? "warning" : "warnings"}</Chip> : null}
        </span>
        <span className="text-xs text-paper/40 group-open:hidden">Open</span>
        <span className="hidden text-xs text-paper/40 group-open:inline">Close</span>
      </summary>

      <div className="grid gap-4 border-t border-white/10 p-4 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-4">
          {lanes.oneTime && u.acceptedApp ? (
            <Panel title="Switch to full time">
              <form action={placeOneTimeMember}>
                <input type="hidden" name="id" value={u.acceptedApp.id} />
                <RolePicker
                  roles={ROLES.filter((r) => isActiveTeamKey(r.key)).map(({ key, name }) => ({ key, name }))}
                  checked={roles.length ? roles.map((m) => m.team.key) : ["VIDEO_CREATOR"]}
                />
                <p className="mt-3 text-xs text-paper/55">{u.firstName} gets an email and an alert, and the full workspace opens.</p>
                <SubmitButton pendingLabel="Switching…" className="mt-3 rounded-full bg-volt px-4 py-2 text-sm font-semibold text-ink">
                  Switch to full time
                </SubmitButton>
              </form>
            </Panel>
          ) : null}
          <Panel title="Roles">
            <div className="flex flex-wrap gap-2">
              {roles.length === 0 ? <p className="text-xs text-paper/40">No role yet.</p> : null}
              {roles.map((m) => (
                <span key={m.id} className="flex items-center gap-1 rounded-full bg-white/5 py-0.5 pl-3 pr-1 text-xs">
                  {m.team.name}
                  {founder ? null : (
                    <RemoveRoleButton
                      userId={u.id}
                      teamId={m.teamId}
                      teamName={m.team.name}
                      name={`${u.firstName} ${u.lastName}`}
                      onlyRole={roles.length === 1}
                    />
                  )}
                </span>
              ))}
            </div>
            {missingRoles.length && !founder ? (
              <form action={addMemberToTeam} className="mt-3 flex gap-2">
                <input type="hidden" name="userId" value={u.id} />
                <select name="teamKey" className="flex-1 rounded-xl border border-white/10 bg-ink px-2 py-1.5 text-xs">
                  {missingRoles.map((r) => (
                    <option key={r.key} value={r.key}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <SubmitButton className="rounded-full border border-volt/40 px-3 py-1 text-xs text-volt" pendingLabel="Adding…">
                  Add role
                </SubmitButton>
              </form>
            ) : null}
          </Panel>

          {founder ? null : (
            <Panel title="Videos they film">
              <form action={setVideoLanes} className="space-y-2 text-sm">
                <input type="hidden" name="userId" value={u.id} />
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="lane" value="EDUCATIONAL" defaultChecked={lanes.educational} />
                  Educational videos <span className="text-xs text-paper/40">(accepts scripts)</span>
                </label>
                <label className={`flex items-center gap-2 ${lanes.canSetPromo ? "" : "opacity-50"}`}>
                  <input
                    type="checkbox"
                    name="lane"
                    value="PROMOTIONAL"
                    defaultChecked={lanes.promotional}
                    disabled={!lanes.canSetPromo}
                  />
                  Promotional videos
                </label>
                {lanes.canSetPromo ? null : (
                  <p className="text-xs text-paper/40">
                    Promotional needs an application on file. You added {u.firstName} directly, so only educational works here.
                  </p>
                )}
                {lanes.oneTime ? (
                  <p className="text-xs text-paper/40">Checking a box moves them off one video and onto full time.</p>
                ) : null}
                <SubmitButton className="rounded-full border border-white/15 px-3 py-1 text-xs" pendingLabel="Saving…">
                  Save videos
                </SubmitButton>
              </form>
            </Panel>
          )}

          <Panel title="At a glance">
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
              <dt className="text-paper/40">Phone</dt>
              <dd>{u.phone || "—"}</dd>
              <dt className="text-paper/40">Grade</dt>
              <dd>{u.gradeLevel ? GRADE_LABELS[u.gradeLevel] : "—"}</dd>
              <dt className="text-paper/40">School</dt>
              <dd>{u.highSchool || "—"}</dd>
              <dt className="text-paper/40">Joined</dt>
              <dd>{u.createdAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</dd>
              <dt className="text-paper/40">Last login</dt>
              <dd>{u.lastLoginAt ? u.lastLoginAt.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "Never"}</dd>
            </dl>
            {u.acceptedApp ? (
              <Link href={`/admin/applications/${u.acceptedApp.id}`} className="mt-3 inline-block text-xs text-volt underline">
                Open application {u.acceptedApp.applicationId}
              </Link>
            ) : null}
          </Panel>

          {founder ? null : (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <form action={viewAsMember}>
                <input type="hidden" name="userId" value={u.id} />
                <button className="rounded-full bg-volt px-3 py-1.5 font-semibold text-ink">View as {u.firstName}</button>
              </form>
              <KickButton userId={u.id} name={`${u.firstName} ${u.lastName}`} />
            </div>
          )}
        </div>

        <div className="space-y-4">
        <Panel title="Change password">
          <PasswordForm userId={u.id} firstName={u.firstName} self={founder} />
        </Panel>
        <Panel title="Details">
          <MemberEditForm
            member={{
              id: u.id,
              firstName: u.firstName,
              lastName: u.lastName,
              email: u.email,
              phone: u.phone,
              gradeLevel: u.gradeLevel,
              highSchool: u.highSchool,
              cityCounty: u.cityCounty,
              bio: u.bio,
              role: u.role,
            }}
          />
        </Panel>
        </div>
      </div>
    </details>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-ink/40 p-4">
      <p className="mb-3 text-[11px] font-semibold text-paper/50">{title}</p>
      {children}
    </div>
  );
}
