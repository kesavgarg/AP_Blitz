/** Puts scripts in teaching order: unit 5.6 before 6.6, and 6.2 before 6.10. */

type Orderable = { title: string; apUnit: string | null };

/** Reads "6.6", "6-6", "Unit 6 Topic 2", "Unit 6" or "Topic 2" out of the unit field, then the title. */
export function unitOf(script: Orderable): [number, number] | null {
  for (const text of [script.apUnit ?? "", script.title]) {
    const words = text.match(/unit\s*(\d{1,2})(?:\D{0,12}?(?:topics?|lessons?)\s*(\d{1,2}))?/i);
    const dotted = text.match(/(?<![\d.])(\d{1,2})\s*[.\-–]\s*(\d{1,2})(?![\d.])/);
    // "Unit 3 Topic 1-2" is topics 1 and 2 of unit 3, not unit 1.
    if (words?.[2]) return [Number(words[1]), Number(words[2])];
    if (dotted) return [Number(dotted[1]), Number(dotted[2])];
    if (words) return [Number(words[1]), Number(words[2] ?? 0)];
    const bare = text === script.apUnit ? text.match(/^\s*(\d{1,2})\s*$/) : null;
    if (bare) return [Number(bare[1]), 0];
  }
  return null;
}

const TO = "\\s*(?:-|–|—|to|through)\\s*";

/** Where a range stops: [2, 3] for "2.1-2.3", "2.1-3", "2.1 to 2.3" or "Unit 2 Topics 1-3". Null when it's one topic. */
export function unitEnd(script: Orderable): [number, number] | null {
  const start = unitOf(script);
  if (!start?.[1]) return null;
  const [unit, topic] = start;
  for (const text of [script.apUnit ?? "", script.title]) {
    const full = text.match(new RegExp(`(?<![\\d.])${unit}\\s*[.\\-–]\\s*${topic}${TO}(\\d{1,2})\\.(\\d{1,2})(?![\\d.])`, "i"));
    // The short way, "2.1-3". In a title it can't have spaces, so "5.6 - 7 facts" stays one topic.
    const gap = text === script.apUnit ? TO : "[-–—]";
    const short = text.match(new RegExp(`(?:(?<![\\d.])${unit}\\.|(?:topics?|lessons?)\\s*)${topic}${gap}(\\d{1,2})(?![\\d.])`, "i"));
    const end: [number, number] | null = full ? [Number(full[1]), Number(full[2])] : short ? [unit, Number(short[1])] : null;
    if (end && (end[0] - unit || end[1] - topic) > 0) return end;
  }
  return null;
}

/** "5.6", "2.1-2.3" for a script that covers several topics, or "Unit 2". */
export function unitLabel(script: Orderable) {
  const unit = unitOf(script);
  if (!unit) return script.apUnit || "No unit";
  if (!unit[1]) return `Unit ${unit[0]}`;
  const end = unitEnd(script);
  return `${unit[0]}.${unit[1]}${end ? `-${end[0]}.${end[1]}` : ""}`;
}

/** "5.6 Industrialization", or just the title when nobody has set a unit. */
export function fullTitle(script: Orderable) {
  const name = shortTitle(script);
  return unitOf(script) && /[a-z]/i.test(name) ? `${unitLabel(script)} ${name}` : name;
}

/** "AP World 5.6 Industrialization" next to a "5.6" label reads twice, so this gives "Industrialization". */
export function shortTitle(script: Orderable) {
  const unit = unitOf(script);
  if (!unit) return script.title;
  const more = unitEnd(script) ? `(?:${TO}(?:\\d{1,2}\\.)?\\d{1,2})?` : "";
  const number = unit[1]
    ? `(?:unit\\s*)?(?:(?<![\\d.])${unit[0]}\\s*[.\\-–]\\s*|${unit[0]}\\s*[,:\\-–]?\\s*(?:topics?|lessons?)\\s*)${unit[1]}${more}`
    : `unit\\s*${unit[0]}`;
  const found = script.title.match(new RegExp(`^((?:AP\\s)?[A-Za-z\\s:]{0,30}?)${number}(?![\\d.])\\s*[:\\-–.]?\\s*`, "i"));
  if (!found) return script.title;
  const rest = script.title.slice(found[0].length);
  if (rest.length > 2 && /[a-z]/i.test(rest)) return rest;
  // "AP World 3.1-3.2" has no name of its own, so what's left is "AP World".
  const before = found[1].trim();
  return /[a-z]/i.test(before) ? before : script.title;
}

const endOf = (script: Orderable) => {
  const end = unitEnd(script);
  return end ? end[0] * 100 + end[1] : 0;
};

export function byUnit(a: Orderable, b: Orderable) {
  const ua = unitOf(a);
  const ub = unitOf(b);
  if (ua && ub) return ua[0] - ub[0] || ua[1] - ub[1] || endOf(a) - endOf(b) || a.title.localeCompare(b.title, "en", { numeric: true });
  if (ua) return -1;
  if (ub) return 1;
  return a.title.localeCompare(b.title, "en", { numeric: true });
}

/** A to Z the way people read the list, where "AP" is dropped: Business, Business in a Blitz, Human Geography. */
export function bySubjectName(a: string, b: string) {
  const bare = (name: string) => name.replace(/^AP /, "");
  return bare(a).localeCompare(bare(b));
}

/** Groups by subject, A to Z, each group in teaching order. */
export function groupBySubject<T extends Orderable & { apSubject: string | null }>(scripts: T[]) {
  const groups = new Map<string, T[]>();
  for (const script of scripts) {
    const key = script.apSubject || NO_SUBJECT;
    groups.set(key, [...(groups.get(key) ?? []), script]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a === NO_SUBJECT ? 1 : b === NO_SUBJECT ? -1 : bySubjectName(a, b)))
    .map(([subject, items]) => ({ subject, items: items.sort(byUnit) }));
}

export const NO_SUBJECT = "No subject";
