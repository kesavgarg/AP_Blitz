import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listSubjects } from "@/lib/catalog";
import { prisma } from "@/lib/prisma";
import { SubjectCard } from "@/components/public/subject-card";
import { VideoCard } from "@/components/public/video-card";
import { flushScheduledAnnouncements } from "@/lib/announcements";
import { countdown, daysBetween, examFor, longDay, todayKey } from "@/lib/exam-dates";
import { SUBJECT_LOGOS } from "@/lib/subjects";
import { studyStreak } from "@/lib/user-days";
import { formatTimestamp } from "@/lib/videos";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard" };

export default async function StudentDashboard() {
  const user = await requireUser();
  await flushScheduledAnnouncements();
  const [subjects, classes, recent, saved, watched, { streak, week }] = await Promise.all([
    listSubjects(),
    prisma.studentClass.findMany({ where: { userId: user.id }, include: { subject: true } }),
    prisma.libraryVideo.findMany({
      where: { status: "PUBLISHED", promotional: false },
      include: { subject: true },
      orderBy: { publishedAt: "desc" },
      take: 24,
    }),
    prisma.savedVideo.findMany({
      where: { userId: user.id, video: { status: "PUBLISHED" } },
      include: { video: true },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.watchProgress.findMany({
      where: { userId: user.id, video: { status: "PUBLISHED" } },
      include: { video: { include: { subject: true } } },
      orderBy: { updatedAt: "desc" },
      take: 200,
    }),
    studyStreak(user.id),
  ]);
  const slugs = classes.map((row) => row.subject.slug);
  const announcements = await prisma.announcement.findMany({
    where: {
      archivedAt: null,
      AND: [
        { OR: [{ scheduledFor: null }, { scheduledFor: { lte: new Date() } }] },
        {
          OR: [
            { audience: { in: ["BLITZERS", "EVERYONE"] } },
            ...(slugs.length ? [{ audience: "SUBJECT" as const, subjectSlug: { in: slugs } }] : []),
          ],
        },
      ],
    },
    orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
    take: 3,
  });

  const selected = new Set(classes.map((row) => row.subjectId));
  const mine = subjects.filter((subject) => selected.has(subject.id));
  const seen = new Set(watched.map((row) => row.videoId));
  // Your classes first, then everything else, and nothing you've already opened.
  const fresh = recent.filter((video) => !seen.has(video.id));
  const suggested = [...fresh.filter((video) => selected.has(video.subjectId)), ...fresh.filter((video) => !selected.has(video.subjectId))].slice(0, 6);
  const resume = watched.find((row) => row.positionSeconds > 5) ?? null;
  const today = todayKey();
  const exams = mine
    .map((subject) => ({ subject, exam: examFor(subject.slug) }))
    .flatMap(({ subject, exam }) => (exam && exam.date >= today ? [{ subject, exam, days: daysBetween(today, exam.date) }] : []))
    .sort((a, b) => a.days - b.days);

  return (
    <div className="max-w-6xl">
      <h1 className="font-display text-4xl leading-[1.04] md:text-5xl">Hey {user.firstName}.</h1>

      <div data-stagger className="mt-6 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <section className="glass flex flex-col justify-between gap-6 rounded-[2rem] p-6 md:p-8">
          {resume ? (
            <>
              <div>
                <p className="text-paper/65">You stopped at {formatTimestamp(resume.positionSeconds)}</p>
                <h2 className="mt-1 font-display text-3xl leading-tight">{resume.video.title}</h2>
                <p className="mt-1 text-paper/65">{resume.video.subject.name}</p>
              </div>
              <Link href={`/videos/watch/${resume.video.id}`} className="velour self-start !px-6 !py-3.5">
                Pick it back up
              </Link>
            </>
          ) : mine.length ? (
            <>
              <div>
                <h2 className="font-display text-3xl leading-tight">{suggested[0] ? suggested[0].title : "You've opened every video."}</h2>
                <p className="mt-2 text-paper/65">{suggested[0] ? `${suggested[0].subject.name}. You haven't seen this one yet.` : "New ones show up here. Ask for a topic if you're stuck."}</p>
              </div>
              <Link href={suggested[0] ? `/videos/watch/${suggested[0].id}` : "/student/requests"} className="velour self-start !px-6 !py-3.5">
                {suggested[0] ? "Watch it" : "Request a video"}
              </Link>
            </>
          ) : (
            <>
              <div>
                <h2 className="font-display text-3xl leading-tight">Which APs are you taking?</h2>
                <p className="mt-2 text-paper/65">Pick them once. You&apos;ll get exam countdowns, a study plan and the right videos first.</p>
              </div>
              <Link href="/student/classes" className="velour self-start !px-6 !py-3.5">
                Pick my classes
              </Link>
            </>
          )}
        </section>

        <section className="rounded-[2rem] bg-white/5 p-6 md:p-8">
          <h2 className="font-display text-3xl leading-tight">
            {streak ? (
              <>
                <span className="text-volt">{streak} {streak === 1 ? "day" : "days"}</span> in a row
              </>
            ) : (
              "Start a streak"
            )}
          </h2>
          <p className="mt-2 text-paper/65">{week.at(-1)?.on ? "Today counts. Come back tomorrow." : "Open one video today and it counts."}</p>
          <ol className="mt-5 grid grid-cols-7 gap-1.5 text-center text-xs text-paper/65">
            {week.map(({ day, on }) => (
              <li key={day}>
                <span
                  aria-hidden="true"
                  className={cn("mx-auto mb-1.5 grid aspect-square w-full max-w-9 place-items-center rounded-full", on ? "bg-volt text-[#170a03]" : "bg-white/8", day === today && !on && "ring-1 ring-volt/60")}
                >
                  {on ? "✓" : ""}
                </span>
                {longDay(day, { weekday: "short" })}
                <span className="sr-only">{on ? ": studied" : ": no videos"}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {exams.length ? (
        <section className="mt-10">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-3xl">Your exams</h2>
            <Link href="/student/plan" className="text-sm font-semibold underline decoration-volt decoration-2 underline-offset-4">
              Open my study plan
            </Link>
          </div>
          <div data-stagger className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {exams.map(({ subject, exam, days }) => (
              <Link key={subject.id} href={`/videos/${subject.slug}`} className="rounded-[1.5rem] p-5" style={{ backgroundColor: subject.color, color: subject.ink }}>
                <p className="font-display text-3xl font-bold">{countdown(days)}</p>
                <p className="mt-1 font-semibold leading-snug">{subject.name}</p>
                <p className="text-sm opacity-80">{longDay(exam.date)}</p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-10">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-3xl">My classes</h2>
          <Link href="/student/classes" className="text-sm font-semibold underline decoration-volt decoration-2 underline-offset-4">
            Change
          </Link>
        </div>
        {mine.length ? (
          <div data-stagger className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {mine.map((subject) => (
              <SubjectCard key={subject.id} href={`/videos/${subject.slug}`} name={subject.name} color={subject.color} ink={subject.ink} icon={subject.icon} count={subject.videoCount} logo={SUBJECT_LOGOS[subject.slug]} />
            ))}
          </div>
        ) : (
          <p className="mt-3 text-paper/65">None picked yet.</p>
        )}
      </section>

      {suggested.length ? (
        <section className="mt-10">
          <h2 className="font-display text-3xl">{mine.length ? "New for you" : "Recently added"}</h2>
          <div data-stagger className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {suggested.map((video) => (
              <VideoCard key={video.id} video={video} />
            ))}
          </div>
        </section>
      ) : null}

      <div className="mt-12 grid gap-8 lg:grid-cols-3">
        <List title="Saved" empty="Tap Save on a video to keep it here." href="/student/saved" items={saved.map((row) => ({ id: row.id, href: `/videos/watch/${row.video.id}`, label: row.video.title }))} />
        <List title="Watched lately" empty="Videos you open show up here." href="/videos" items={watched.slice(0, 5).map((row) => ({ id: row.id, href: `/videos/watch/${row.video.id}`, label: row.video.title }))} />
        <List title="Announcements" empty="Nothing new." href="/student/announcements" items={announcements.map((row) => ({ id: row.id, href: "/student/announcements", label: row.title }))} />
      </div>
    </div>
  );
}

function List({ title, items, empty, href }: { title: string; items: { id: string; href: string; label: string }[]; empty: string; href: string }) {
  return (
    <section className="border-t border-white/12 pt-5">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-2xl">{title}</h2>
        <Link href={href} className="text-sm text-paper/65 underline underline-offset-4">
          See all
        </Link>
      </div>
      {items.length ? (
        <ul className="mt-3 space-y-2.5">
          {items.map((item) => (
            <li key={item.id}>
              <Link href={item.href} className="hover:text-volt">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-paper/60">{empty}</p>
      )}
    </section>
  );
}
