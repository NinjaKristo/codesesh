/**
 * The browser side of the search rules in `codesesh-core`: a plain word matches that whole word,
 * quotes match an exact phrase, and `*` stands for any run of word characters. Letters, digits
 * and accents make up a word; `_`, `-` and `.` separate words. Han text has no word separators,
 * so a Han character never extends its neighbour's word.
 */
const WORD = "\\p{Alphabetic}\\p{N}\\p{M}";
/** Terminal colour codes end in a letter that would otherwise stick to the word they colour. */
const COLOUR_CODE = "\\u001b\\[[0-9;]*[A-Za-z]";
const WORD_START = `(?:(?<![${WORD}])|(?<=\\p{Script=Han}|${COLOUR_CODE}))`;
const WORD_END = `(?:(?![${WORD}])|(?=\\p{Script=Han}))`;

interface SearchTerm {
  text: string;
  quoted: boolean;
}

/** Terms a text has to contain, as OR-ed groups of AND-ed terms. */
export function parseSearchTerms(query: string): SearchTerm[][] {
  const groups: SearchTerm[][] = [[]];
  for (const token of query.match(/"[^"]*"|\S+/g) ?? []) {
    if (/^OR$/i.test(token)) {
      if (groups.at(-1)!.length > 0) groups.push([]);
      continue;
    }
    const quoted = token.length >= 2 && token.startsWith('"') && token.endsWith('"');
    const text = (quoted ? token.slice(1, -1) : token).trim();
    // A bare `*` stands for any word, so it narrows nothing.
    if (text && (quoted || !/^\*+$/.test(text))) groups.at(-1)!.push({ text, quoted });
  }
  return groups.filter((group) => group.length > 0);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
}

function termSource({ text, quoted }: SearchTerm): string {
  const body = text
    .split(quoted ? /(\s+)/ : /(\s+|\*)/)
    .map((part) =>
      /^\s+$/.test(part)
        ? "\\s+"
        : part === "*" && !quoted
          ? `(?:(?!\\p{Script=Han})[${WORD}_])*`
          : escapeRegExp(part),
    )
    .join("");
  const bounded = (edge: string) =>
    (/[\p{Alphabetic}\p{N}]/u.test(edge) && !/\p{Script=Han}/u.test(edge)) ||
    (edge === "*" && !quoted);
  const chars = [...text];
  return `${bounded(chars[0]!) ? WORD_START : ""}${body}${bounded(chars.at(-1)!) ? WORD_END : ""}`;
}

export function buildTermPattern(term: SearchTerm): RegExp {
  return new RegExp(termSource(term), "iu");
}

export function buildHighlightPattern(query?: string): RegExp | null {
  const sources = new Set(
    parseSearchTerms(query ?? "")
      .flat()
      .map(termSource),
  );
  if (sources.size === 0) return null;
  return new RegExp(`(${[...sources].join("|")})`, "giu");
}

export function matchesHighlightPattern(text: string, pattern: RegExp | null): boolean {
  if (!pattern || !text) return false;
  pattern.lastIndex = 0;
  return pattern.test(text);
}

export function isTextContentBlock(value: unknown): value is { type: "text"; text: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    value.type === "text" &&
    "text" in value &&
    typeof value.text === "string"
  );
}

export function valueMatchesHighlight(value: unknown, pattern: RegExp | null, depth = 0): boolean {
  if (!pattern || value == null || depth > 8) return false;
  if (typeof value === "string") return matchesHighlightPattern(value, pattern);
  if (typeof value === "number" || typeof value === "boolean") {
    return matchesHighlightPattern(String(value), pattern);
  }
  if (Array.isArray(value)) {
    return value.some((item) => valueMatchesHighlight(item, pattern, depth + 1));
  }
  if (typeof value === "object") {
    if (isTextContentBlock(value)) return matchesHighlightPattern(value.text, pattern);
    for (const [key, nested] of Object.entries(value)) {
      if (matchesHighlightPattern(key, pattern)) return true;
      if (valueMatchesHighlight(nested, pattern, depth + 1)) return true;
    }
  }
  return false;
}
