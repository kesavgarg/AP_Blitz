import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { countdown, daysBetween, examFor, longDay, todayKey } from "@/lib/exam-dates";
import { byUnit, unitOf } from "@/lib/script-order";
import { UNIT_COUNTS } from "@/lib/study-plan";
import { PlanBoard } from "@/components/student/plan-board";
import { FocusTimer } from "@/components/student/focus-timer";

export const dynamic = "force-dynamic";
export const metadata = { title: "Study plan" };

export default async function PlanPage() {
  const user = await requireUser();
  const [classes, videos] = await Promise.all([
    prisma.studentClass.findMany({ where: { userId: user.id }, include: { subject: true } }),
    prisma.libraryVideo.findMany({
      where: { status: "PUBLISHED", promotional: false, subject: { classes: { some: { userId: user.id } } } },
      select: { id: true, title: true, unit: true, subjectId: true },
    }),
  ]);
  const today = todayKey();
  const plans = classes
    .map(({ subject }) => ({ subject, exam: examFor(subject.slug) }))
    .filter((row): row is { subject: (typeof classes)[number]["subject"]; exam: NonNullable<ReturnType<typeof examFor>> } => Boolean(row.exam))
    .sort((a, b) => a.exam.date.localeCompare(b.exam.date));

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <h1 className="font-display text-4xl leading-[1.04] md:text-5xl">Study plan</h1>
          <p className="mt-2 max-w-xl text-paper/70">
            Your units, spread out from this week to exam day. The last weeks are left open for practice tests.
          </p>
        </div>
        <FocusTimer />
      </div>

      {plans.length ? (
        <div className="mt-8 space-y-6">
          {plans.map(({ subject, exam }, i) => (
            <PlanBoard
              key={subject.id}
              owner={user.id}
              startOpen={i === 0}
              today={today}
              slug={subject.slug}
              name={subject.name}
              color={subject.color}
              ink={subject.ink}
              examDate={exam.date}
              examLabel={`${longDay(exam.date)} (${countdown(daysBetween(today, exam.date)).toLowerCase()})`}
              defaultUnits={UNIT_COUNTS[subject.slug] ?? null}
              videos={videos
                .filter((video) => video.subjectId === subject.id)
                .map((video) => ({ id: video.id, title: video.title, apUnit: video.unit }))
                .sort(byUnit)
                .map((video) => ({ id: video.id, title: video.title, unit: unitOf(video)?.[0] ?? null }))}
            />
          ))}
        </div>
      ) : (
        <div className="glass mt-8 rounded-[2rem] p-8">
          <h2 className="font-display text-2xl">Pick your classes first.</h2>
          <p className="mt-2 text-paper/70">Then your plan shows up here, with the right exam date for each one.</p>
          <Link href="/student/classes" className="velour mt-5">
            Pick my classes
          </Link>
        </div>
      )}
    </div>
  );
}
