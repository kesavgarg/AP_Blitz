import { addDays, daysBetween } from "./exam-dates";

export type PlanWeek = {
  /** Monday, YYYY-MM-DD */
  start: string;
  end: string;
  kind: "learn" | "review";
  units: number[];
};

/** Units in the course as College Board splits it. Students can change it to match their teacher. */
export const UNIT_COUNTS: Record<string, number> = {
  "ap-human-geography": 7,
  "ap-world-history": 9,
  "ap-psychology": 5,
  "ap-us-history": 9,
  "ap-european-history": 9,
  "ap-government": 5,
  "ap-macroeconomics": 6,
  "ap-microeconomics": 6,
  "ap-calculus-ab": 8,
  "ap-calculus-bc": 10,
  "ap-biology": 8,
  "ap-chemistry": 9,
  "ap-environmental-science": 9,
};

function mondayOf(key: string) {
  const day = new Date(`${key}T00:00:00Z`).getUTCDay();
  return addDays(key, day === 0 ? -6 : 1 - day);
}

/**
 * Spreads the units a student still has to cover over the weeks until the exam,
 * and keeps the last stretch (about a fifth, 1 to 3 weeks) for practice tests.
 */
export function buildPlan({ today, exam, firstUnit, lastUnit }: { today: string; exam: string; firstUnit: number; lastUnit: number }): PlanWeek[] {
  if (daysBetween(today, exam) <= 0) return [];
  const starts: string[] = [];
  for (let monday = mondayOf(today); monday < exam; monday = addDays(monday, 7)) starts.push(monday);

  const units = Array.from({ length: Math.max(0, lastUnit - firstUnit + 1) }, (_, i) => firstUnit + i);
  const review = starts.length < 3 || !units.length ? (units.length ? 0 : starts.length) : Math.min(3, Math.max(1, Math.round(starts.length / 5)));
  const learn = starts.length - review;

  return starts.map((start, i) => {
    const sunday = addDays(start, 6);
    const end = sunday < exam ? sunday : addDays(exam, -1);
    if (i >= learn) return { start, end, kind: "review", units: [] };
    // With more weeks than units, a unit takes several weeks. With fewer, a week takes several units.
    const from = Math.floor((i * units.length) / learn);
    const to = Math.max(from + 1, Math.floor(((i + 1) * units.length) / learn));
    return { start, end, kind: "learn", units: units.slice(from, to) };
  });
}

/** Days in a row, ending today or yesterday, that appear in the list of YYYY-MM-DD days. */
export function streakOf(days: Iterable<string>, today: string) {
  const seen = new Set(days);
  let day = seen.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (seen.has(day)) {
    count += 1;
    day = addDays(day, -1);
  }
  return count;
}
