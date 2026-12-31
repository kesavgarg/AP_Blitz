import type { Metadata } from "next";
import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { listSubjects } from "@/lib/catalog";
import { countdown, daysBetween, EXAM_SOURCE, EXAM_YEAR, EXAMS, FIRST_EXAM_DAY, longDay, SESSION_LABEL, todayKey, type Exam } from "@/lib/exam-dates";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: `${EXAM_YEAR} AP exam dates and countdown`,
  description: `Every ${EXAM_YEAR} AP exam date in one place, with a countdown for each class and a one-tap calendar download.`,
  alternates: { canonical: "/exams" },
};

export default async function ExamsPage() {
  const [user, subjects] = await Promise.all([getSessionUser(), listSubjects()]);
  const mine = new Set(
    user?.role === "BLITZER"
      ? (await prisma.studentClass.findMany({ where: { userId: user.id }, select: { subject: { select: { slug: true } } } })).map((row) => row.subject.slug)
      : [],
  );
  const bySlug = new Map(subjects.map((subject) => [subject.slug, subject]));
  const today = todayKey();
  const left = daysBetween(today, FIRST_EXAM_DAY);
  const days = [...new Set(EXAMS.map((exam) => exam.date))].map((date) => ({ date, exams: EXAMS.filter((exam) => exam.date === date) }));
  const myExams = EXAMS.filter((exam) => exam.slug && mine.has(exam.slug));

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-10">
      <h1 className="max-w-3xl font-display text-[2.4rem] leading-[1.02] md:text-6xl">
        {left > 1 ? (
          <>
            <span className="text-volt">{left} days</span> until AP exams.
          </>
        ) : left === 1 ? (
          "AP exams start tomorrow."
        ) : (
          `${EXAM_YEAR} AP exam dates`
        )}
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-paper/70">
        They run May 3 to 7 and May 10 to 14. Tap Calendar next to a class to save its date to your phone.
      </p>

      {myExams.length ? (
        <section className="mt-10">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="font-display text-3xl">Your exams</h2>
            <a href={`/api/exam-calendar?ids=${myExams.map((exam) => exam.id).join(",")}`} className="velour !py-2.5 !text-sm">
              Add all to my calendar
            </a>
          </div>
          <div data-stagger className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {myExams.map((exam) => (
              <div key={exam.id} className="glass rounded-[1.8rem] p-6">
                <p className="font-display text-4xl font-bold text-volt">{countdown(daysBetween(today, exam.date))}</p>
                <h3 className="mt-2 font-display text-xl">{exam.name}</h3>
                <p className="mt-1 text-sm text-paper/65">
                  {longDay(exam.date)}. {SESSION_LABEL[exam.session]}.
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div className="mt-12 space-y-10">
        {days.map(({ date, exams }) => {
          const until = daysBetween(today, date);
          return (
            <section key={date} aria-label={longDay(date)} className={cn("grid gap-4 border-t border-white/12 pt-6 md:grid-cols-[13rem_1fr]", until < 0 && "opacity-50")}>
              <div>
                <h2 className="font-display text-2xl leading-tight">{longDay(date, { weekday: "long" })}</h2>
                <p className="text-paper/65">{longDay(date, { month: "long", day: "numeric" })}</p>
                <p className="mt-1 text-sm font-semibold text-volt">{countdown(until)}</p>
              </div>
              <div className="grid gap-6 sm:grid-cols-2">
                {(["morning", "afternoon", "due"] as const).map((session) => {
                  const list = exams.filter((exam) => exam.session === session);
                  if (!list.length) return null;
                  return (
                    <div key={session}>
                      <h3 className="text-sm font-medium text-paper/60">{SESSION_LABEL[session]}</h3>
                      <ul className="mt-2 space-y-2">
                        {list.map((exam) => (
                          <ExamRow key={exam.id} exam={exam} color={exam.slug ? bySlug.get(exam.slug)?.color : undefined} videos={exam.slug ? (bySlug.get(exam.slug)?.videoCount ?? 0) : 0} />
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <div className="glass mt-14 flex flex-wrap items-center justify-between gap-5 rounded-[2rem] p-7">
        <div className="max-w-xl">
          <h2 className="font-display text-2xl">Want a week-by-week plan?</h2>
          <p className="mt-1 text-paper/70">Pick your classes and we&apos;ll spread the units out from today until each exam.</p>
        </div>
        <Link href={user?.role === "BLITZER" ? "/student/plan" : "/register"} className="velour !px-6 !py-3.5">
          {user?.role === "BLITZER" ? "Open my study plan" : "Make a free account"}
        </Link>
      </div>

      <p className="mt-8 text-sm text-paper/60">
        Dates come from{" "}
        <a href={EXAM_SOURCE} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
          College Board&apos;s {EXAM_YEAR} schedule
        </a>
        . Some places start at a different time, so check the exact time with your school. AP is a trademark of College Board, which isn&apos;t part of this site.
      </p>
    </div>
  );
}

function ExamRow({ exam, color, videos }: { exam: Exam; color?: string; videos: number }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-white/6 py-2 pl-4 pr-2">
      <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color ?? "rgba(255,255,255,0.3)" }} />
      <span className="min-w-0 flex-1 font-medium leading-snug">
        {videos ? (
          <Link href={`/videos/${exam.slug}`} className="underline decoration-white/25 underline-offset-4 hover:decoration-volt">
            {exam.name}
          </Link>
        ) : (
          exam.name
        )}
      </span>
      <a href={`/api/exam-calendar?ids=${exam.id}`} aria-label={`Add ${exam.name} to my calendar`} className="shrink-0 rounded-full bg-white/8 px-3 py-2 text-xs font-semibold hover:bg-white/15">
        + Calendar
      </a>
    </li>
  );
}
