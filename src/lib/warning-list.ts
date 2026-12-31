export const MAX_WARNINGS = 3;

export type Warning = { at: string; note: string };

/** Reads the warnings saved on a log row, dropping anything that isn't one. */
export function readWarnings(metadata: unknown): Warning[] {
  const list = metadata && typeof metadata === "object" && !Array.isArray(metadata) ? (metadata as { warnings?: unknown }).warnings : null;
  if (!Array.isArray(list)) return [];
  return list
    .filter((row): row is { at: string; note?: unknown } => Boolean(row) && typeof row.at === "string" && !Number.isNaN(Date.parse(row.at)))
    .map((row) => ({ at: row.at, note: typeof row.note === "string" ? row.note : "" }))
    .slice(0, MAX_WARNINGS);
}

/** Adds one, unless there are already three or the page it was pressed on is out of date. */
export function addWarning(list: Warning[], seen: number, warning: Warning): Warning[] | null {
  return list.length === seen && list.length < MAX_WARNINGS ? [...list, warning] : null;
}
