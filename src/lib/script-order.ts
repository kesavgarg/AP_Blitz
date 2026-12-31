/** Puts scripts in teaching order: unit 5.6 before 6.6, and 6.2 before 6.10. */

type Orderable = { title: string; apUnit: string | null };

/** Reads "6.6", "6-6", "Unit 6 Topic 2", "Unit 6" or "Topic 2" out of the unit field, then the title. */
export function unitOf(script: Orderable): [number, number] | null {
  for (const text of [script.apUnit ?? "", script.title]) {
    const words = text.match(/unit\s*(\d{1,2})(?:\D{0,12}?(?:topic|lesson)\s*(\d{1,2}))?/i);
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

export function unitLabel(script: Orderable) {
  const unit = unitOf(script);
  if (!unit) return script.apUnit || "No unit";
  return unit[1] ? `${unit[0]}.${unit[1]}` : `Unit ${unit[0]}`;
}

/** "5.6 Industrialization", or just the title when nobody has set a unit. */
export function fullTitle(script: Orderable) {
  return unitOf(script) ? `${unitLabel(script)} ${shortTitle(script)}` : shortTitle(script);
}

/** "AP World 5.6 Industrialization" next to a "5.6" label reads twice, so this gives "Industrialization". */
export function shortTitle(script: Orderable) {
  const spelled = script.title.replace(/^(?:AP\s)?[A-Za-z\s:]{0,30}?unit\s*\d{1,2}\s*[,:\-–]?\s*(?:topic|lesson)\s*\d{1,2}\s*[:\-–.]?\s*/i, "");
  if (spelled !== script.title && spelled.length > 2) return spelled;
  const label = unitLabel(script).replace(".", "\\s*[.\\-–]\\s*");
  if (!/\d/.test(label)) return script.title;
  const rest = script.title.replace(new RegExp(`^(?:AP\\s)?[A-Za-z\\s]{0,30}?(?<![\\d.])${label}(?![\\d.])\\s*[:\\-–.]?\\s*`, "i"), "");
  // "AP World 3.1-3.2" has no name of its own, so what's left over would just be "3.2".
  return rest.length > 2 && /[a-z]/i.test(rest) ? rest : script.title;
}

export function byUnit(a: Orderable, b: Orderable) {
  const ua = unitOf(a);
  const ub = unitOf(b);
  if (ua && ub) return ua[0] - ub[0] || ua[1] - ub[1] || a.title.localeCompare(b.title, "en", { numeric: true });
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
