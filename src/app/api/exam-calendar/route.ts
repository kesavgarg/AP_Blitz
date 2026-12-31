import { NextRequest } from "next/server";
import { addDays, EXAM_SOURCE, EXAMS, SESSION_LABEL } from "@/lib/exam-dates";
import { SITE_URL } from "@/lib/site";

const compact = (day: string) => day.replaceAll("-", "");
const escape = (text: string) => text.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");

/** A calendar file with the exams asked for, each with a nudge one week and one day before. */
export function GET(req: NextRequest) {
  const wanted = new Set((req.nextUrl.searchParams.get("ids") ?? "").split(",").filter(Boolean));
  const exams = wanted.size ? EXAMS.filter((exam) => wanted.has(exam.id)) : EXAMS;
  if (!exams.length) return new Response("No exam with that name.", { status: 404 });
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//AP Blitz//Exam dates//EN",
    "CALSCALE:GREGORIAN",
    "X-WR-CALNAME:AP exams",
    ...exams.flatMap((exam) => [
      "BEGIN:VEVENT",
      `UID:${exam.id}-${exam.date}@apblitz.com`,
      "DTSTAMP:20261230T000000Z",
      `DTSTART;VALUE=DATE:${compact(exam.date)}`,
      `DTEND;VALUE=DATE:${compact(addDays(exam.date, 1))}`,
      `SUMMARY:${escape(`AP ${exam.name}${exam.session === "due" ? " due" : " exam"}`)}`,
      `DESCRIPTION:${escape(`${SESSION_LABEL[exam.session]}. Check the exact time with your school.\nReview: ${SITE_URL}/videos\nDates: ${EXAM_SOURCE}`)}`,
      ...[7, 1].flatMap((days) => ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escape(`AP ${exam.name}`)}`, `TRIGGER:-P${days}D`, "END:VALARM"]),
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
  ];
  // Calendar files may not have lines over 75 bytes; longer ones continue after a space.
  const folded = lines.map((line) => line.match(/.{1,70}/gu)?.join("\r\n ") ?? line).join("\r\n");
  return new Response(`${folded}\r\n`, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="ap-exams.ics"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
