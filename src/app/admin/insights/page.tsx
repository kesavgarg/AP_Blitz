import Link from "next/link";
import { requireFounder } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { addDays, daysBetween, longDay, todayKey } from "@/lib/exam-dates";
import { fullTitle } from "@/lib/script-order";
import { WATCHED } from "@/lib/user-days";
import { RankedBars, WeekColumns, type Bar } from "@/components/admin/charts";

export const dynamic = "force-dynamic";
export const metadata = { title: "Insights" };

const WEEKS = 12;
const DAY = 86_400_000;

/** The Monday of the week a day falls in. */
function monday(day: string) {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  return addDays(day, -((weekday + 6) % 7));
}

export default async function InsightsPage() {
  await requireFounder();
  const today = todayKey();
  const first = addDays(monday(today), -7 * (WEEKS - 1));
  // A day of slack, so nobody near midnight on the first Monday is missed.
  const since = new Date(Date.parse(`${first}T00:00:00Z`) - DAY);

  const [students, applications, watching, videos, scripts, finished] = await Promise.all([
    prisma.user.findMany({ where: { role: "BLITZER", createdAt: { gte: since } }, select: { createdAt: true } }),
    prisma.application.findMany({ where: { submittedAt: { gte: since } }, select: { submittedAt: true } }),
    prisma.videoEvent.findMany({ where: { action: WATCHED, createdAt: { gte: since } }, select: { userId: true, createdAt: true } }),
    prisma.libraryVideo.findMany({
      where: { status: "PUBLISHED" },
      select: { title: true, viewCount: true, promotional: true, subject: { select: { name: true } } },
      orderBy: { viewCount: "desc" },
    }),
    prisma.script.groupBy({ by: ["status"], _count: true }),
    prisma.contentHistory.findMany({
      where: { action: "Finished and cleared from Accepted" },
      select: { createdAt: true, content: { select: { script: { select: { title: true, apUnit: true } }, video: { select: { assignedAt: true, creatorId: true } } } } },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
  ]);

  const starts = Array.from({ length: WEEKS }, (_, i) => addDays(first, i * 7));
  const byWeek = (dates: Date[]): Bar[] => {
    const counts = new Map(starts.map((start) => [start, 0]));
    for (const date of dates) {
      const start = monday(todayKey(date));
      if (counts.has(start)) counts.set(start, counts.get(start)! + 1);
    }
    return starts.map((start) => ({ label: longDay(start, { month: "short", day: "numeric" }), detail: longDay(start, { month: "long", day: "numeric" }), value: counts.get(start)! }));
  };
  // Each student counts once a week, however many videos they open.
  const seen = new Set<string>();
  const studentWeeks = watching.filter((event) => {
    const key = `${event.userId}:${monday(todayKey(event.createdAt))}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const classViews = new Map<string, number>();
  for (const video of videos) {
    if (!video.promotional) classViews.set(video.subject.name, (classViews.get(video.subject.name) ?? 0) + video.viewCount);
  }
  const count = (...keys: string[]) => scripts.filter((row) => keys.includes(row.status)).reduce((sum, row) => sum + row._count, 0);

  const makerIds = [...new Set(finished.map((row) => row.content.video?.creatorId).filter((id): id is string => Boolean(id)))];
  const makers = new Map(
    (await prisma.user.findMany({ where: { id: { in: makerIds } }, select: { id: true, firstName: true, lastName: true } })).map((maker) => [maker.id, `${maker.firstName} ${maker.lastName}`]),
  );
  const perMaker = new Map<string, number>();
  const days: number[] = [];
  for (const row of finished) {
    const video = row.content.video;
    if (!video?.creatorId) continue;
    const name = makers.get(video.creatorId) ?? "A former member";
    perMaker.set(name, (perMaker.get(name) ?? 0) + 1);
    if (video.assignedAt && video.assignedAt < row.createdAt) days.push(daysBetween(todayKey(video.assignedAt), todayKey(row.createdAt)));
  }
  days.sort((a, b) => a - b);
  const typical = days.length ? days[Math.floor(days.length / 2)] : null;
  const last = finished[0]?.content.script;
  const totalViews = videos.reduce((sum, video) => sum + video.viewCount, 0);
  const rank = (map: Map<string, number>) => [...map].map(([label, value]) => ({ label, value })).filter((bar) => bar.value > 0).sort((a, b) => b.value - a.value);

  return (
    <div>
      <h1 className="font-display text-[2.05rem] leading-[1.05] md:text-5xl">
        <span className="text-volt">{totalViews.toLocaleString("en-US")}</span> views on {videos.length} {videos.length === 1 ? "video" : "videos"}.
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-paper/70">Only you can see this page. Views are counted on this site, so Instagram and YouTube views aren&apos;t in here.</p>

      <div data-stagger className="mt-9 grid gap-4 lg:grid-cols-3">
        <WeekColumns title="New student accounts" unit="new accounts" bars={byWeek(students.map((row) => row.createdAt))} />
        <WeekColumns title="Applications" unit="applications" bars={byWeek(applications.map((row) => row.submittedAt))} />
        <WeekColumns
          title="Students watching"
          note={studentWeeks.length ? "Students who opened a video that week" : "Counting starts with this update"}
          unit="students"
          bars={byWeek(studentWeeks.map((event) => event.createdAt))}
        />
      </div>

      <div data-stagger className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <RankedBars
          title="Most watched videos"
          head="Video"
          bars={videos.filter((video) => video.viewCount > 0).slice(0, 8).map((video) => ({ label: video.title, detail: video.promotional ? "Promotional" : video.subject.name, value: video.viewCount }))}
          empty="No views yet."
        />
        <RankedBars title="Views by class" head="Class" bars={rank(classViews).slice(0, 10)} empty="No views yet." />
        <RankedBars
          title="Where scripts are"
          head="Stage"
          bars={[
            { label: "Draft", value: count("DRAFT", "SUBMITTED", "NEEDS_REVISION") },
            { label: "Published, waiting for a maker", value: count("APPROVED") },
            { label: "Being recorded", value: count("ASSIGNED") },
            { label: "Archived", value: count("COMPLETED") },
          ]}
          empty="No scripts yet."
        />
        <RankedBars
          title="Videos finished by each maker"
          note={
            typical === null
              ? undefined
              : `Usually ${typical === 0 ? "the same day" : `${typical} ${typical === 1 ? "day" : "days"}`} from accepting to done.${last ? ` Last one: ${fullTitle(last)}.` : ""}`
          }
          head="Maker"
          bars={rank(perMaker)}
          empty="Nobody has finished one yet."
        />
      </div>

      <p className="mt-8 text-paper/65">
        Looking for what students want next? Open{" "}
        <Link href="/admin/requests" className="font-semibold text-paper underline decoration-volt decoration-2 underline-offset-4">
          video requests
        </Link>
        .
      </p>
    </div>
  );
}
