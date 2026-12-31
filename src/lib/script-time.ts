/** How fast a person talks in a short video. */
export const TALK_WPM = 165;

export type PromptLine = { text: string; label: boolean };

/** Lines like "HOOK:" or "POINT 1" are directions, not words to say. */
export function isLabel(line: string) {
  return /^[A-Z0-9 #&'’/()-]{2,40}:?$/.test(line.trim()) && /[A-Z]/.test(line);
}

/** A script cut at its blank lines, with the heading pulled off each part that starts with one. */
export function scriptBlocks(body: string) {
  // Browsers save line breaks as \r\n, so even those out first.
  return body
    .replace(/\r\n?/g, "\n")
    .trim()
    .split(/\n\s*\n/)
    .filter(Boolean)
    .map((block) => {
      const [first, ...rest] = block.split("\n");
      return isLabel(first) && rest.length ? { label: first.trim().replace(/:$/, ""), text: rest.join("\n") } : { label: null, text: block };
    });
}

export function promptLines(body: string): PromptLine[] {
  return body
    .split("\n")
    .map((text) => text.trim())
    .filter(Boolean)
    .map((text) => ({ text, label: isLabel(text) }));
}

export function spokenWords(body: string) {
  return promptLines(body)
    .filter((line) => !line.label)
    .reduce((sum, line) => sum + (line.text.match(/[\p{L}\p{N}][\p{L}\p{N}'’.-]*/gu)?.length ?? 0), 0);
}

export function spokenSeconds(body: string, wpm = TALK_WPM) {
  return Math.round((spokenWords(body) / wpm) * 60);
}

/** "45 sec" or "1 min 20 sec" */
export function sayTime(seconds: number) {
  if (seconds < 60) return `${seconds} sec`;
  const rest = seconds % 60;
  return rest ? `${Math.floor(seconds / 60)} min ${rest} sec` : `${seconds / 60} min`;
}
