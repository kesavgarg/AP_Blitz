import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { GRADE_LABELS, getRoleByKey, ROLES } from "@/lib/roles";
import { formatDateTime } from "@/lib/utils";
import { acceptApplication, placeOneTimeMember, rejectApplication, updateApplicationStatus } from "@/actions/admin";
import { SubmitButton } from "@/components/ui/submit-button";

export default async function ApplicationDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const app = await prisma.application.findUnique({ where: { id } });
  if (!app) notFound();
  const nos = [
    app.expectContribute,
    app.expectRespond,
    app.expectRemoval,
    app.expectConduct,
    app.expectDeadlines,
  ].filter((v) => v === "NO").length;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <article className="rounded-3xl border border-white/10 bg-navy p-6">
        <p className="text-xs text-volt">{app.applicationId}</p>
        <h1 className="font-display text-4xl">
          {app.firstName} {app.lastName}
        </h1>
        <p className="text-sm text-paper/60">
          {GRADE_LABELS[app.gradeLevel]} · {app.highSchool}
          {app.cityCounty ? ` · ${app.cityCounty}` : ""}
        </p>
        <p className="mt-2 text-sm">
          {app.email} · {app.phone}
        </p>
        <p className="mt-2 text-xs text-paper/40">Submitted {formatDateTime(app.submittedAt)}</p>
        {app.photoUrl ? (
          // Applicant photo stored on our file route. Admin session is required to load it.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={app.photoUrl} alt="" className={`mt-4 rounded-2xl object-cover ${app.commitment === "ONE_TIME" ? "h-72 w-72" : "h-40 w-40"}`} />
        ) : (
          <p className="mt-4 text-sm text-coral">No photo uploaded.</p>
        )}
        {app.commitment === "ONE_TIME" ? (
          <p className="mt-3 text-sm text-volt">Photo is in. Decide if they should film one video.</p>
        ) : null}
        <p className="mt-4 text-sm">
          {app.commitment === "ONE_TIME"
            ? "One video, one time"
            : app.videoLane === "BOTH"
              ? "Video taker · educational + promotional"
            : app.videoLane === "PROMOTIONAL"
              ? "Video taker · promotional videos only"
              : app.videoLane === "EDUCATIONAL"
                ? "Video taker · educational videos"
                : getRoleByKey(app.firstChoice)?.name ?? app.firstChoice}
        </p>
        {nos > 0 ? (
          <p className="mt-4 rounded-xl bg-coral/20 px-3 py-2 text-sm text-coral">
            Answered No to {nos} expectation question{nos > 1 ? "s" : ""}.
          </p>
        ) : null}
        {app.deadlineScenario ? (
          <div className="mt-6 grid gap-2 text-sm">
            <p>Keeps the site open for notifications: {app.expectContribute}</p>
            <p>Understands they can be removed: {app.expectRemoval}</p>
            <p>Weekly deadline: {app.expectDeadlines}</p>
          </div>
        ) : null}
        {app.apClasses ? <Section t="AP classes" b={app.apClasses} /> : null}
        {app.experience ? <Section t="Experience" b={app.experience} /> : null}
        {app.deadlineScenario ? <Section t="If they miss a deadline" b={app.deadlineScenario} /> : null}
        {app.additionalInfo ? <Section t="Anything else" b={app.additionalInfo} /> : null}
      </article>
      <div className="space-y-4">
        {app.status === "ACCEPTED" && app.issuedTempPassword ? (
          <div className="rounded-3xl border border-volt/40 bg-volt/10 p-5 text-sm">
            <p className="font-display text-xl text-volt">Accepted {app.firstName} {app.lastName}</p>
            <p className="mt-2">
              Congratulations email + a setup link{" "}
              {app.lastEmailStatus === "sent" ? "were sent" : "were prepared"} for{" "}
              <strong>{app.email}</strong>. They should open the link in Safari or Chrome (not
              Gmail&apos;s preview), choose a password, and land in the workspace.
            </p>
            <p className="mt-3 rounded-xl bg-black/40 px-3 py-2 font-mono text-xs">
              Email: {app.email}
              <br />
              Temp password: {app.issuedTempPassword}
            </p>
            {app.lastEmailStatus === "sent" ? (
              <p className="mt-2 text-emerald-400">Email sent to their personal inbox.</p>
            ) : (
              <p className="mt-2 text-coral">
                Email did not send{app.lastEmailStatus ? ` (${app.lastEmailStatus})` : ""}. Copy
                the password above and text it, then add SMTP in Settings so the next one goes
                out automatically.
              </p>
            )}
          </div>
        ) : null}
        <form action={updateApplicationStatus} className="rounded-3xl border border-white/10 bg-navy p-5">
          <h2 className="font-display text-xl">Status</h2>
          <input type="hidden" name="id" value={app.id} />
          <select name="status" defaultValue={app.status} className="mt-3 w-full rounded-xl bg-ink px-3 py-2">
            <option value="NEW">New</option>
            <option value="UNDER_REVIEW">Under review</option>
            <option value="WAITLISTED">Waitlisted</option>
          </select>
          <button className="mt-3 rounded-full border border-white/20 px-4 py-2 text-sm">Update</button>
        </form>
        {app.status !== "ACCEPTED" && app.commitment === "ONE_TIME" ? (
          <form action={acceptApplication} className="rounded-3xl border border-volt/30 bg-navy p-5">
            <h2 className="font-display text-xl">Accept them to film this video?</h2>
            <p className="mt-1 text-sm text-paper/60">
              Look at the photo. Accepting emails <strong>{app.email}</strong> a setup link. They only get the one-video steps.
            </p>
            <input type="hidden" name="id" value={app.id} />
            <input type="hidden" name="role" value="VIDEO_CREATOR" />
            <SubmitButton pendingLabel="Letting them in…" className="mt-4 rounded-full bg-volt px-4 py-2 font-semibold text-ink">
              Accept them to film
            </SubmitButton>
          </form>
        ) : null}
        {app.status !== "ACCEPTED" && app.commitment !== "ONE_TIME" ? (
          <form action={acceptApplication} className="rounded-3xl border border-volt/30 bg-navy p-5">
            <h2 className="font-display text-xl">Accept</h2>
            <p className="mt-1 text-sm text-paper/60">
              Creates their account and emails <strong>{app.email}</strong> a button that opens
              AP Blitz so they can choose a password. The email also includes a backup login
              link and temporary password.
            </p>
            <input type="hidden" name="id" value={app.id} />
            <p className="mt-3 text-sm text-paper/70">Put them on every role they should actually do:</p>
            <div className="mt-2 grid gap-2">
              {ROLES.map((r) => (
                <label key={r.key} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    name="roles"
                    value={r.key}
                    defaultChecked={r.key === app.firstChoice}
                  />
                  {r.name}
                </label>
              ))}
            </div>
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input type="checkbox" name="makeLeader" /> Make team lead
            </label>
            <SubmitButton pendingLabel="Letting them in…" className="mt-4 rounded-full bg-volt px-4 py-2 font-semibold text-ink">
              Accept and email them
            </SubmitButton>
          </form>
        ) : null}
        {app.status === "ACCEPTED" && app.commitment === "ONE_TIME" && app.joinRequestedAt ? (
          <form action={placeOneTimeMember} className="rounded-3xl border border-volt/30 bg-navy p-5">
            <h2 className="font-display text-xl">They want to join</h2>
            <p className="mt-1 text-sm text-paper/60">
              {app.firstName} asked to join the team. Pick the team. When they refresh, that workspace is what they see.
            </p>
            <input type="hidden" name="id" value={app.id} />
            <div className="mt-3 grid gap-2">
              {ROLES.map((r) => (
                <label key={r.key} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="roles" value={r.key} defaultChecked={r.key === "VIDEO_CREATOR"} />
                  {r.name}
                </label>
              ))}
            </div>
            <button className="mt-4 rounded-full bg-volt px-4 py-2 font-semibold text-ink">
              Put them on this team
            </button>
          </form>
        ) : null}
        {app.status === "ACCEPTED" ? (
          <p className="rounded-3xl border border-white/10 p-5 text-sm">
            Accepted{app.assignedRole ? ` as ${getRoleByKey(app.assignedRole)?.name ?? app.assignedRole}` : ""}. They
            can open the setup link in their email, or log in with the temporary password sent to {app.email}.
          </p>
        ) : null}
        {app.status !== "REJECTED" ? (
          <form action={rejectApplication} className="rounded-3xl border border-white/10 bg-navy p-5">
            <h2 className="font-display text-xl">Decline</h2>
            <p className="mt-1 text-sm text-paper/60">
              Emails a decision to <strong>{app.email}</strong>.
            </p>
            <input type="hidden" name="id" value={app.id} />
            <textarea name="reason" placeholder="Optional note for the email" className="mt-3 w-full rounded-xl bg-ink px-3 py-2" />
            <button className="mt-4 rounded-full border border-coral/40 px-4 py-2 text-sm text-coral">
              Decline and email them
            </button>
          </form>
        ) : null}
      </div>
    </div>
  );
}

function Section({ t, b }: { t: string; b: string }) {
  return (
    <div className="mt-5">
      <p className="text-xs uppercase tracking-wider text-paper/40">{t}</p>
      <p className="mt-1 whitespace-pre-wrap text-sm">{b}</p>
    </div>
  );
}
