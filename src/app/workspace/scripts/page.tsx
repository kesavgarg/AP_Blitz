import { formatStampDay } from "@/lib/eastern";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ScriptStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canWriteScripts, isFounder, requireUser } from "@/lib/auth";
import { archiveScript, deleteScript, publishScript, saveScript } from "@/actions/content";
import { SCRIPT_SUBJECTS } from "@/lib/ap-subjects";
import { groupBySubject, unitLabel } from "@/lib/script-order";
import { cn } from "@/lib/utils";
import { SubmitButton } from "@/components/ui/submit-button";
import { ConfirmSubmit } from "@/components/ui/confirm-submit";
import { VelourButton } from "@/components/ui/velour-button";
import { Icon } from "@/components/ui/icon";
import { ListFilter } from "@/components/ui/list-filter";
import { ScriptEditor } from "@/components/workspace/script-editor";
import { LiveRefresh } from "@/components/workspace/live-refresh";

export const dynamic = "force-dynamic";

type View = "open" | "accepted" | "archived";
const VIEWS: { key: View; label: string }[] = [
  { key: "open", label: "Open" },
  { key: "accepted", label: "Accepted" },
  { key: "archived", label: "Archived" },
];

function viewOf(status: ScriptStatus): View {
  if (status === "ASSIGNED") return "accepted";
  if (status === "COMPLETED") return "archived";
  return "open";
}

const INPUT = "w-full rounded-2xl border border-black/10 px-4 py-3";

export const metadata = { title: "Scripts" };

export default async function ScriptsWorkspace({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; subject?: string; error?: string; view?: string }>;
}) {
  const user = await requireUser();
  if (!canWriteScripts(user)) notFound();
  const founder = isFounder(user);
  const params = await searchParams;
  const scripts = await prisma.script.findMany({
    select: {
      id: true,
      title: true,
      apSubject: true,
      apUnit: true,
      status: true,
      author: { select: { firstName: true, lastName: true } },
      contentItem: { select: { video: { select: { creatorId: true, creatorStatus: true, assignedAt: true } } } },
    },
  });
  const takerIds = [...new Set(scripts.map((s) => s.contentItem.video?.creatorId).filter((v): v is string => Boolean(v)))];
  const takers = await prisma.user.findMany({
    where: { id: { in: takerIds } },
    select: { id: true, firstName: true, lastName: true },
  });
  const takerName = new Map(takers.map((t) => [t.id, `${t.firstName} ${t.lastName}`]));
  const acceptedBy = (script: (typeof scripts)[number]) => {
    const taker = script.contentItem.video?.creatorId;
    return taker ? (takerName.get(taker) ?? "a former member") : null;
  };

  const asked = params.id ? scripts.find((s) => s.id === params.id) : undefined;
  const view: View = asked
    ? viewOf(asked.status)
    : params.view === "accepted" || params.view === "archived"
      ? params.view
      : "open";
  const shown = scripts.filter((s) => viewOf(s.status) === view);
  const groups = groupBySubject(shown);
  const openSubject = asked?.apSubject ?? params.subject ?? groups[0]?.subject;
  const active = asked ?? groups.find((g) => g.subject === openSubject)?.items[0] ?? groups[0]?.items[0] ?? null;
  const body = active ? ((await prisma.script.findUnique({ where: { id: active.id }, select: { body: true } }))?.body ?? "") : "";
  const activeTaker = active ? acceptedBy(active) : null;
  const activeVideo = active?.contentItem.video;

  return (
    <div>
      <LiveRefresh />
      <div className="flex flex-wrap items-end justify-between gap-5">
        <h1 className="font-display text-[2.05rem] leading-[1.05] text-ink md:text-5xl">Scripts</h1>
        <form action={saveScript} className="flex flex-wrap items-center gap-3">
          <input type="hidden" name="title" value="Untitled script" />
          <input type="hidden" name="body" value="" />
          <select
            name="apSubject"
            aria-label="Subject for the new script"
            defaultValue={openSubject && openSubject !== "No subject" ? openSubject : ""}
            className="max-w-full rounded-full border border-black/10 px-4 py-3 text-sm"
          >
            <option value="">Pick a subject</option>
            {SCRIPT_SUBJECTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <VelourButton width={156} height={54} pendingLabel="Creating…">
            New script
          </VelourButton>
        </form>
      </div>

      <nav aria-label="Script lists" className="mt-6 inline-flex rounded-full bg-white p-1">
        {VIEWS.map((item) => (
          <Link
            key={item.key}
            href={`/workspace/scripts?view=${item.key}`}
            aria-current={view === item.key ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold",
              view === item.key ? "bg-volt text-[#170a03]" : "text-ink/70",
            )}
          >
            {item.key === "archived" ? <Icon name="archive" /> : null}
            {item.label}
            <span className="opacity-60">{scripts.filter((s) => viewOf(s.status) === item.key).length}</span>
          </Link>
        ))}
      </nav>

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <aside id="script-list" className="rounded-[1.8rem] bg-white p-3 lg:sticky lg:top-4 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
          {shown.length > 5 ? <ListFilter within="script-list" label="Search these scripts" className="mb-2 px-1 pt-1 text-ink" /> : null}
          {groups.length === 0 ? (
            <p className="px-3 py-4 text-sm text-ink/60">
              {view === "open"
                ? "No open scripts. Start one with New script."
                : view === "accepted"
                  ? "Nobody is working on a script right now."
                  : "Nothing archived yet."}
            </p>
          ) : null}
          {groups.map((group) => (
            <details key={group.subject} data-find-group open={group.subject === (active?.apSubject || "No subject")} className="group">
              <summary className="flex cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 font-display text-lg font-bold text-ink">
                {group.subject.replace(/^AP /, "")}
                <span className="text-sm font-medium text-ink/50">{group.items.length}</span>
              </summary>
              <div className="space-y-1 pb-3">
                {group.items.map((s) => {
                  const on = s.id === active?.id;
                  const by = acceptedBy(s);
                  return (
                    <Link
                      key={s.id}
                      data-find={`${group.subject} ${unitLabel(s)} ${s.title} ${by ?? ""}`}
                      href={`/workspace/scripts?id=${s.id}`}
                      scroll={false}
                      aria-current={on ? "true" : undefined}
                      className={cn("flex gap-3 rounded-xl px-3 py-2", on ? "bg-volt text-[#170a03]" : "text-ink/80")}
                    >
                      <span className="w-[4.75rem] shrink-0 whitespace-nowrap pt-px text-sm font-bold opacity-70">{unitLabel(s)}</span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{s.title || "Untitled"}</span>
                        <span className="block truncate text-xs opacity-65">
                          {by ? `Accepted by ${by}` : s.status === "APPROVED" ? "Published, waiting for a maker" : "Draft"}
                        </span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </details>
          ))}
        </aside>

        {active ? (
          <div className="rounded-[1.8rem] bg-white p-5 md:p-7">
            {params.error ? <p className="mb-4 rounded-2xl bg-coral/15 px-4 py-3 text-sm text-coral">{params.error}</p> : null}

            {activeTaker ? (
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-volt/12 px-5 py-4">
                <p className="text-ink">
                  <strong>{activeTaker}</strong>{" "}
                  {activeVideo?.creatorStatus === "done"
                    ? "finished this one"
                    : activeVideo?.creatorStatus === "submitted"
                      ? "uploaded the video"
                      : "accepted this"}
                  {activeVideo?.assignedAt ? (
                    <span className="text-ink/60"> (accepted {formatStampDay(activeVideo.assignedAt)})</span>
                  ) : null}
                </p>
                {founder ? (
                  <form action={archiveScript}>
                    <input type="hidden" name="id" value={active.id} />
                    {view === "archived" ? <input type="hidden" name="restore" value="true" /> : null}
                    <SubmitButton className="velour" pendingLabel="Moving…">
                      {view === "archived" ? "Bring it back" : "Archive it"}
                    </SubmitButton>
                  </form>
                ) : null}
              </div>
            ) : null}

            <form key={active.id} action={saveScript} className="space-y-4">
              <input type="hidden" name="id" value={active.id} />
              <input
                name="title"
                aria-label="Title"
                defaultValue={active.title}
                placeholder="Script title"
                className="w-full rounded-xl border-none !bg-transparent font-display text-3xl font-bold"
              />
              <div className="grid gap-3 sm:grid-cols-[1fr_11rem]">
                <select name="apSubject" aria-label="Subject" defaultValue={active.apSubject ?? ""} className={INPUT}>
                  <option value="">Pick a subject</option>
                  {SCRIPT_SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <input
                  name="apUnit"
                  aria-label="Unit and topic, like 5.6 or 2.1-2.3"
                  defaultValue={active.apUnit ?? ""}
                  placeholder="5.6 or 2.1-2.3"
                  className={INPUT}
                />
              </div>
              {unitLabel(active) === "No unit" ? (
                <p className="text-sm text-coral">Add the unit number so makers get this in the right order.</p>
              ) : null}
              <ScriptEditor id={active.id} body={body} className={cn(INPUT, "leading-7")} />
              <div className="flex flex-wrap items-center gap-3">
                <SubmitButton className="rounded-full bg-ink px-5 py-3 text-sm font-semibold text-paper" pendingLabel="Saving…">
                  Save changes
                </SubmitButton>
                <Link href={`/workspace/prompter/${active.id}`} className="inline-flex items-center gap-2 rounded-full border border-black/10 px-4 py-2.5 text-sm font-semibold text-ink">
                  <Icon name="camera" /> Read it on the teleprompter
                </Link>
              </div>
            </form>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-black/10 pt-6">
              {view === "open" && active.status !== "APPROVED" ? (
                <form action={publishScript} className="flex flex-wrap items-center gap-4">
                  <input type="hidden" name="id" value={active.id} />
                  <VelourButton width={136} height={52} pendingLabel="Publishing…">
                    Publish
                  </VelourButton>
                  <span className="text-sm text-ink/60">Save first. Then makers can accept it.</span>
                </form>
              ) : (
                <p className="text-sm text-ink/60">
                  {active.author ? `Written by ${active.author.firstName} ${active.author.lastName}` : ""}
                </p>
              )}
              <form action={deleteScript}>
                <input type="hidden" name="id" value={active.id} />
                <ConfirmSubmit
                  className="inline-flex items-center gap-2 rounded-full border border-coral/40 px-4 py-2.5 text-sm font-semibold text-coral"
                  confirmLabel="Delete it"
                  note={
                    activeTaker && activeVideo?.creatorStatus !== "done"
                      ? `${activeTaker} is working on this. Delete it for good?`
                      : "Delete it for good?"
                  }
                >
                  <Icon name="trash" /> Delete
                </ConfirmSubmit>
              </form>
            </div>
          </div>
        ) : (
          <div className="glass rounded-[1.8rem] p-8">
            {params.error ? <p className="mb-3 text-coral">{params.error}</p> : null}
            <p className="font-display text-2xl text-ink">Nothing here yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
