/**
 * Stable ids for exam-style questions, shared by the server (which renders
 * and serves the questions) and the browser (which remembers which ones the
 * reader missed). Pure: no React, no filesystem.
 *
 *   c:<lesson>:<hash>              a question written inline in a lesson
 *   x:<lesson>:<variant>:<id>      a question from a lesson's exam simulation
 *
 * Inline questions have no id of their own, so theirs is a hash of the stem:
 * moving a question within its lesson keeps the id, rewording it starts over.
 */

/** FNV-1a (32-bit) of the whitespace-normalised stem, in base 36. */
export function stemHash(stem: string): string {
  const normal = stem.replace(/\s+/g, " ").trim();
  let hash = 0x811c9dc5;
  for (let i = 0; i < normal.length; i += 1) {
    hash ^= normal.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

export function lessonQuestionId(lesson: string, hash: string): string {
  return `c:${lesson}:${hash}`;
}

export function examQuestionId(
  lesson: string,
  variant: string,
  id: string,
): string {
  return `x:${lesson}:${variant}:${id}`;
}

/** The lesson a question id belongs to. */
export function lessonOfQuestion(id: string): string {
  return id.split(":")[1] ?? "";
}

/** "1.4" from a skill such as "Task 1.4"; the domain is the part before the dot. */
export function taskOfSkill(
  skill: string | undefined,
): { domain: string; task: string } | null {
  const match = /(\d+)(?:\.(\d+))?/.exec(skill ?? "");
  if (!match) return null;
  return {
    domain: match[1],
    task: match[2] ? `${match[1]}.${match[2]}` : match[1],
  };
}
