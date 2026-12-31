/**
 * The 2027 AP Exam schedule, copied from College Board on Dec 30, 2026:
 * https://apcentral.collegeboard.org/exam-administration-ordering-scores/exam-dates
 * Next year: change YEAR and the days below. Everything else follows.
 */
export const EXAM_YEAR = 2027;
export const EXAM_SOURCE = "https://apcentral.collegeboard.org/exam-administration-ordering-scores/exam-dates";

export type Exam = {
  /** Short id used in links and calendar files. */
  id: string;
  name: string;
  /** YYYY-MM-DD */
  date: string;
  session: "morning" | "afternoon" | "due";
  /** The matching class on AP Blitz, when there is one. */
  slug?: string;
};

const DAYS: [string, Exam["session"], [name: string, slug?: string][]][] = [
  ["04-30", "due", [["Research (final paper)", "ap-research"], ["Computer Science Principles (Create task)"], ["Seminar (performance tasks)"]]],
  ["05-03", "morning", [["Human Geography", "ap-human-geography"], ["Physics C: Mechanics", "ap-physics-c-mechanics"]]],
  ["05-03", "afternoon", [["Biology", "ap-biology"], ["Italian Language and Culture"]]],
  ["05-04", "morning", [["Business with Personal Finance"], ["US Government and Politics", "ap-government"]]],
  ["05-04", "afternoon", [["European History", "ap-european-history"], ["Microeconomics", "ap-microeconomics"]]],
  ["05-05", "morning", [["Cybersecurity"], ["English Literature and Composition", "ap-english-literature"]]],
  ["05-05", "afternoon", [["Physics 1", "ap-physics-1"], ["Physics C: Electricity and Magnetism", "ap-physics-c-em"]]],
  ["05-06", "morning", [["French Language and Culture", "ap-french"], ["Physics 2", "ap-physics-2"], ["World History: Modern", "ap-world-history"]]],
  ["05-06", "afternoon", [["African American Studies"], ["Chemistry", "ap-chemistry"]]],
  ["05-07", "morning", [["German Language and Culture"], ["US History", "ap-us-history"]]],
  ["05-07", "afternoon", [["Macroeconomics", "ap-macroeconomics"]]],
  ["05-07", "due", [["Art and Design (portfolio)"]]],
  ["05-10", "morning", [["Calculus AB", "ap-calculus-ab"], ["Calculus BC", "ap-calculus-bc"]]],
  ["05-10", "afternoon", [["Music Theory"], ["Seminar", "ap-seminar"]]],
  ["05-11", "morning", [["Japanese Language and Culture"], ["Precalculus", "ap-precalculus"]]],
  ["05-11", "afternoon", [["Statistics", "ap-statistics"]]],
  ["05-12", "morning", [["English Language and Composition", "ap-english-language"]]],
  ["05-12", "afternoon", [["Art History"], ["Computer Science A", "ap-computer-science-a"]]],
  ["05-13", "morning", [["Spanish Language and Culture", "ap-spanish"]]],
  ["05-13", "afternoon", [["Chinese Language and Culture"], ["Environmental Science", "ap-environmental-science"]]],
  ["05-14", "morning", [["Comparative Government and Politics"], ["Computer Science Principles", "ap-computer-science-principles"], ["Spanish Literature and Culture"]]],
  ["05-14", "afternoon", [["Latin"], ["Psychology", "ap-psychology"]]],
];

const toId = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const EXAMS: Exam[] = DAYS.flatMap(([day, session, names]) =>
  names.map(([name, slug]) => ({ id: slug ?? toId(name), name, date: `${EXAM_YEAR}-${day}`, session, slug })),
);

export const FIRST_EXAM_DAY = `${EXAM_YEAR}-05-03`;

export const SESSION_LABEL: Record<Exam["session"], string> = {
  morning: "Morning, usually 8 a.m.",
  afternoon: "Afternoon, usually 12 p.m.",
  due: "Due online by 11:59 p.m. ET",
};

export function examFor(slug: string) {
  return EXAMS.find((exam) => exam.slug === slug) ?? null;
}

/** Today's calendar date in Georgia, where most of our students are, as YYYY-MM-DD. */
export function todayKey(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(now);
}

const asUtc = (key: string) => Date.parse(`${key}T00:00:00Z`);

/** Whole days between two YYYY-MM-DD dates. */
export function daysBetween(from: string, to: string) {
  return Math.round((asUtc(to) - asUtc(from)) / 86_400_000);
}

export function addDays(key: string, days: number) {
  return new Date(asUtc(key) + days * 86_400_000).toISOString().slice(0, 10);
}

/** "Thursday, May 6" */
export function longDay(key: string, opts: Intl.DateTimeFormatOptions = { weekday: "long", month: "long", day: "numeric" }) {
  return new Date(asUtc(key)).toLocaleDateString("en-US", { ...opts, timeZone: "UTC" });
}

export function countdown(days: number) {
  if (days < 0) return "Done";
  if (days === 0) return "Today";
  return days === 1 ? "Tomorrow" : `${days} days`;
}
