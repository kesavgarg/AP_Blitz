import Link from "next/link";
import { countdown, daysBetween, examFor, longDay, todayKey } from "@/lib/exam-dates";

/** "Exam in 124 days, Thursday, May 6". Shows nothing once the exam has passed. */
export function ExamChip({ slug, className = "" }: { slug: string; className?: string }) {
  const exam = examFor(slug);
  if (!exam) return null;
  const days = daysBetween(todayKey(), exam.date);
  if (days < 0) return null;
  return (
    <Link href="/exams" className={`inline-flex flex-wrap items-baseline gap-x-2 rounded-full px-4 py-2 text-sm font-semibold ${className}`}>
      <span>{days > 1 ? `Exam in ${countdown(days)}` : `Exam ${countdown(days).toLowerCase()}`}</span>
      <span className="font-normal opacity-75">{longDay(exam.date)}</span>
    </Link>
  );
}
