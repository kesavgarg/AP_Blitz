import { formatStamp } from "@/lib/eastern";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { isFounder, requireAdmin } from "@/lib/auth";
import { GRADE_LABELS, getRoleByKey, ROLES } from "@/lib/roles";
import { acceptApplication, placeOneTimeMember, rejectApplication, updateApplicationStatus } from "@/actions/admin";
import { RolePicker } from "@/components/admin/role-picker";
import { SubmitButton } from "@/components/ui/submit-button";

export const metadata = { title: "Application" };

export default async function ApplicationDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const founder = isFounder(await requireAdmin());
  const { id } = await params;
  const app = await prisma.application.findUnique({ where: { id } });
  if (!app) notFound();
  const placed = app.acceptedUserId
    ? await prisma.teamMembership.findMany({ where: { userId: app.acceptedUserId }, select: { team: { select: { key: true } } } })
    : [];
  const placedAs = placed.map((row) => getRoleByKey(row.team.key)?.name ?? row.team.key).join(" and ");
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
        <p className="mt-2 text-xs text-paper/40">Submitted {formatStamp(app.submittedAt)}</p>
        {app.photoUrl ? (
          // Applicant photo stored on our file route. Admin session is required to load it.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={app.photoUrl} alt="" className={`mt-4 rounded-2xl object-cover ${app.commitment === "ONE_TIME" ? "h-72 w-72" : "h-40 w-40"}`} />
        ) : (
          <p className="mt-4 text-sm text-coral">No photo uploaded.</p>
        )}
        {app.commitment === "ONE_TIME" && app.photoUrl && app.status !== "ACCEPTED" ? (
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
        {!founder && app.status !== "ACCEPTED" ? (
          <p className="rounded-3xl border border-white/10 bg-navy p-5 text-sm text-paper/70">Only Kesav can accept people and give them roles.</p>
        ) : null}
        {founder && app.status !== "ACCEPTED" && app.commitment === "ONE_TIME" ? (
          <form action={acceptApplication} className="rounded-3xl border border-volt/30 bg-navy p-5">
            <h2 className="font-display text-xl">Accept them to film this video?</h2>
            <p className="mt-1 text-sm text-paper/60">
              Look at the photo. Accepting emails <strong>{app.email}</strong> a setup link. They only get the one-video steps.
            </p>
            <input type="hidden" name="id" value={app.id} />
            <input type="hidden" name="role" value="VIDEO_CREATOR" />
            <SubmitButton pendingLabel="Letting them in…" className="velour mt-5 !px-6 !py-3.5">
              Accept them to film
            </SubmitButton>
          </form>
        ) : null}
        {founder && app.status !== "ACCEPTED" && app.commitment === "ONE_TIME" ? (
          <form id="full-time" action={acceptApplication} className="scroll-mt-28 rounded-3xl border border-white/15 bg-navy p-5">
            <h2 className="font-display text-xl">Or make them full time</h2>
            <p className="mt-1 text-sm text-paper/60">
              Accepts them onto the team instead of one video. They get the full workspace and the same setup email.
            </p>
            <input type="hidden" name="id" value={app.id} />
            <input type="hidden" name="joinTeam" value="true" />
            <div className="mt-3">
              <RolePicker roles={ROLES.map(({ key, name }) => ({ key, name }))} checked={["VIDEO_CREATOR"]} />
            </div>
            <SubmitButton pendingLabel="Letting them in…" className="velour mt-5 !px-6 !py-3.5">
              Accept as full time
            </SubmitButton>
          </form>
        ) : null}
        {founder && app.status !== "ACCEPTED" && app.commitment !== "ONE_TIME" ? (
          <form action={acceptApplication} className="rounded-3xl border border-volt/30 bg-navy p-5">
            <h2 className="font-display text-xl">Accept</h2>
            <p className="mt-1 text-sm text-paper/60">
              Creates their account and emails <strong>{app.email}</strong> a button that opens
              AP Blitz so they can choose a password. The email also includes a backup login
              link and temporary password.
            </p>
            <input type="hidden" name="id" value={app.id} />
            <p className="mt-3 text-sm text-paper/70">Pick one role or several.</p>
            <div className="mt-3">
              <RolePicker roles={ROLES.map(({ key, name }) => ({ key, name }))} checked={[app.firstChoice]} />
            </div>
            <SubmitButton pendingLabel="Letting them in…" className="velour mt-5 !px-6 !py-3.5">
              Accept and email them
            </SubmitButton>
          </form>
        ) : null}
        {founder && app.status === "ACCEPTED" && app.commitment === "ONE_TIME" && app.acceptedUserId ? (
          <form id="full-time" action={placeOneTimeMember} className="scroll-mt-28 rounded-3xl border border-volt/30 bg-navy p-5">
            <h2 className="font-display text-xl">{app.joinRequestedAt ? "They want to join" : "Switch to full time"}</h2>
            <p className="mt-1 text-sm text-paper/60">
              {app.joinRequestedAt ? `${app.firstName} asked to join the team. ` : `${app.firstName} is on one video right now. `}
              Pick their roles. They get an email and an alert, and the full workspace opens for them.
            </p>
            <input type="hidden" name="id" value={app.id} />
            <div className="mt-3">
              <RolePicker roles={ROLES.map(({ key, name }) => ({ key, name }))} checked={["VIDEO_CREATOR"]} />
            </div>
            <SubmitButton pendingLabel="Switching…" className="velour mt-5 !px-6 !py-3.5">
              Switch to full time
            </SubmitButton>
          </form>
        ) : null}
        {app.status === "ACCEPTED" ? (
          <p className="rounded-3xl border border-white/10 p-5 text-sm">
            Accepted{placedAs ? ` as ${placedAs}` : ""}. They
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
      <p className="text-xs text-paper/40">{t}</p>
      <p className="mt-1 whitespace-pre-wrap text-sm">{b}</p>
    </div>
  );
}
