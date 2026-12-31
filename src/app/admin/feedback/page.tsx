import { formatStamp } from "@/lib/eastern";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { isFounder, requireAdmin } from "@/lib/auth";
import { setRequestStatusAction } from "@/actions/library";
import { SubmitButton } from "@/components/ui/submit-button";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const STATUS: Record<string, string> = { NEW: "New", PLANNED: "Planned", COMPLETED: "Done", DECLINED: "Declined" };

/** Video requests and feedback from student accounts in one inbox. Feedback is Kesav's only. */
export const metadata = { title: "Feedback and requests" };

export default async function AdminInboxPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const user = await requireAdmin();
  const founder = isFounder(user);
  const { show: asked } = await searchParams;
  const show = asked === "requests" || (asked === "feedback" && founder) ? asked : "all";
  const [requests, videos, feedback] = await Promise.all([
    prisma.videoRequest.findMany({
      include: { subject: true, user: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.libraryVideo.findMany({ where: { status: "PUBLISHED" }, orderBy: { title: "asc" }, select: { id: true, title: true } }),
    founder
      ? prisma.feedbackSubmission.findMany({
          include: { user: true, subject: true, video: true },
          orderBy: { createdAt: "desc" },
        })
      : [],
  ]);
  const rows = [
    ...(show === "feedback" ? [] : requests.map((item) => ({ type: "request" as const, at: item.createdAt, item }))),
    ...(show === "requests" ? [] : feedback.map((item) => ({ type: "feedback" as const, at: item.createdAt, item }))),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());
  const tabs = [
    { key: "all", label: "Everything", n: requests.length + feedback.length },
    { key: "requests", label: "Requests", n: requests.length },
    { key: "feedback", label: "Feedback", n: feedback.length },
  ];

  return (
    <div>
      <h1 className="font-display text-4xl md:text-6xl">{founder ? "Feedback and requests" : "Requests"}</h1>
      <p className="mt-3 text-paper/65">From student accounts, newest first.</p>
      {founder ? (
        <nav aria-label="Filter" className="mt-6 inline-flex rounded-full bg-white/7 p-1">
          {tabs.map((tab) => (
            <Link
              key={tab.key}
              href={`/admin/feedback?show=${tab.key}`}
              aria-current={show === tab.key ? "page" : undefined}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-semibold",
                show === tab.key ? "bg-volt text-[#170a03]" : "text-paper/70",
              )}
            >
              {tab.label} <span className="opacity-60">{tab.n}</span>
            </Link>
          ))}
        </nav>
      ) : null}
      <div className="mt-5 space-y-3">
        {rows.map((row) =>
          row.type === "request" ? (
            <article key={row.item.id} className="rounded-3xl border border-white/10 bg-navy p-5 md:p-6">
              <p className="text-sm font-semibold text-volt">Video request</p>
              <h2 className="mt-1 font-display text-2xl">
                {row.item.subject.name}, {row.item.unit}
              </h2>
              <p className="mt-2 text-paper/85">{row.item.prompt}</p>
              {row.item.details ? <p className="mt-1 text-paper/65">{row.item.details}</p> : null}
              <p className="mt-2 text-sm text-paper/50">
                {row.item.user.firstName} {row.item.user.lastName}, {formatStamp(row.item.createdAt)}
              </p>
              <form action={setRequestStatusAction} className="mt-4 flex flex-wrap gap-2">
                <input type="hidden" name="id" value={row.item.id} />
                <select name="status" aria-label="Status" defaultValue={row.item.status} className="rounded-full bg-black/40 px-4 py-2 text-sm">
                  {Object.entries(STATUS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <select
                  name="videoId"
                  aria-label="Video that answers it"
                  defaultValue={row.item.videoId || ""}
                  className="max-w-full rounded-full bg-black/40 px-4 py-2 text-sm"
                >
                  <option value="">No video linked</option>
                  {videos.map((video) => (
                    <option key={video.id} value={video.id}>
                      {video.title}
                    </option>
                  ))}
                </select>
                <SubmitButton className="velour !py-2.5 !text-sm" pendingLabel="Saving…">
                  Update
                </SubmitButton>
              </form>
            </article>
          ) : (
            <article key={row.item.id} className="rounded-3xl border border-white/10 bg-navy p-5 md:p-6">
              <p className="text-sm font-semibold text-rose">
                Feedback{row.item.subject ? `, ${row.item.subject.name}` : ""}
              </p>
              <p className="mt-2 text-lg text-paper/90">{row.item.message}</p>
              <p className="mt-2 text-sm text-paper/50">
                {row.item.user.firstName} {row.item.user.lastName}, {formatStamp(row.item.createdAt)}
                {row.item.video ? `, about ${row.item.video.title}` : ""}
              </p>
            </article>
          ),
        )}
        {!rows.length ? <p className="rounded-3xl bg-navy p-8 text-paper/65">Nothing here yet.</p> : null}
      </div>
    </div>
  );
}
