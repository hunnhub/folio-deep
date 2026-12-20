/**
 * Shared text matching for the search UIs (the site-wide palette and the
 * course tracker). Everything runs on "folded" text: lowercased, diacritics
 * stripped one character at a time so every folded index lines up with the
 * original string. That alignment is what lets highlight ranges computed on
 * folded text be applied straight to the source (searching "worter" still
 * marks "Wörter").
 */

const COMBINING_MARKS = /[\u0300-\u036f]/g;

const foldCache = new Map<string, string>();

function foldChar(char: string): string {
  let folded = foldCache.get(char);
  if (folded === undefined) {
    folded = char.normalize("NFD").replace(COMBINING_MARKS, "").toLowerCase();
    // The mapping must stay strictly one-to-one or offsets would drift.
    if (folded.length !== 1) folded = char.toLowerCase();
    if (folded.length !== 1) folded = char;
    foldCache.set(char, folded);
  }
  return folded;
}

export function foldText(text: string): string {
  let out = "";
  for (let i = 0; i < text.length; i++) out += foldChar(text[i]);
  return out;
}

/** Split a query into folded tokens; empty input gives an empty list. */
export function tokenize(query: string): string[] {
  return foldText(query).split(/\s+/).filter(Boolean);
}

function atWordStart(text: string, index: number): boolean {
  if (index <= 0) return true;
  return !/[a-z0-9]/.test(text[index - 1]);
}

function isSubsequence(needle: string, haystack: string): boolean {
  let at = 0;
  for (const char of needle) {
    at = haystack.indexOf(char, at);
    if (at === -1) return false;
    at += 1;
  }
  return true;
}

/** Pre-folded fields of one searchable document. */
export type SearchFields = {
  title: string;
  context: string;
  keywords: string;
};

/**
 * How strongly one query token matches one document; 0 means no match.
 * Title matches outrank context, context outranks hidden keywords, and
 * within a field a whole-word start beats a mid-word substring. The loose
 * subsequence fallback only kicks in for tokens of three or more characters
 * so a stray pair of letters never drags in noise.
 */
function scoreToken(fields: SearchFields, token: string): number {
  const { title, context, keywords } = fields;

  if (title === token) return 90;
  if (title.startsWith(token)) return 64;
  const inTitle = title.indexOf(token);
  if (inTitle !== -1) return atWordStart(title, inTitle) ? 46 : 28;

  const inContext = context.indexOf(token);
  if (inContext !== -1) return atWordStart(context, inContext) ? 20 : 12;

  const inKeywords = keywords.indexOf(token);
  if (inKeywords !== -1) return atWordStart(keywords, inKeywords) ? 10 : 7;

  if (token.length >= 3 && isSubsequence(token, title)) return 6;
  return 0;
}

/** Score a whole query. Every token must land somewhere or the doc is out. */
export function scoreQuery(fields: SearchFields, tokens: string[]): number {
  let total = 0;
  for (const token of tokens) {
    const score = scoreToken(fields, token);
    if (score === 0) return 0;
    total += score;
  }
  return total;
}

export type MatchRange = { start: number; end: number };

/**
 * Where the tokens appear in `text`, as merged non-overlapping ranges in the
 * original string's indices. Used to draw highlight marks.
 */
export function matchRanges(text: string, tokens: string[]): MatchRange[] {
  if (tokens.length === 0) return [];
  const folded = foldText(text);
  const hits: MatchRange[] = [];

  for (const token of tokens) {
    if (!token) continue;
    let from = 0;
    while (hits.length < 24) {
      const at = folded.indexOf(token, from);
      if (at === -1) break;
      hits.push({ start: at, end: at + token.length });
      from = at + token.length;
    }
  }

  hits.sort((a, b) => a.start - b.start || a.end - b.end);
  const merged: MatchRange[] = [];
  for (const hit of hits) {
    const last = merged[merged.length - 1];
    if (last && hit.start <= last.end) {
      last.end = Math.max(last.end, hit.end);
    } else {
      merged.push({ ...hit });
    }
  }
  return merged;
}
