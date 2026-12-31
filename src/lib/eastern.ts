/**
 * Real moments (when someone applied, when an announcement goes out) shown and typed in Georgia time.
 * The live server's own clock is UTC, so it can't be left to guess.
 * Calendar and deadline fields don't use this: they store the time exactly as typed.
 */
const ZONE = "America/New_York";

export function formatStamp(date: Date | string) {
  return new Date(date).toLocaleString("en-US", {
    timeZone: ZONE,
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatStampDay(date: Date | string) {
  return new Date(date).toLocaleDateString("en-US", { timeZone: ZONE, month: "short", day: "numeric", year: "numeric" });
}

/** A moment as `<input type="datetime-local">` wants it. */
export function easternInput(date: Date) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: ZONE, dateStyle: "short", timeStyle: "short" }).format(date).replace(" ", "T");
}

/** Reads a `<input type="datetime-local">` value as Georgia time. */
export function parseEastern(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) return null;
  const wall = value.slice(0, 16);
  const asUtc = Date.parse(`${wall}:00Z`);
  if (Number.isNaN(asUtc)) return null;
  // Georgia is 4 or 5 hours behind. Whichever one reads back as what was typed is right.
  for (const hours of [4, 5]) {
    const moment = new Date(asUtc + hours * 3_600_000);
    if (easternInput(moment) === wall) return moment;
  }
  return new Date(asUtc + 5 * 3_600_000);
}
