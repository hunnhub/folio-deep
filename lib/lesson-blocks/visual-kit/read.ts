/**
 * Strict readers for visual-kit JSON.
 *
 * The older lab blocks validate quietly: an item that fails a check is dropped
 * and the lab renders with fewer pieces than were written. That made "I wrote
 * five panels and four appear" the main authoring bug. The kit does the
 * opposite. Every problem is collected with its exact path, unknown keys are
 * rejected (so a typo never vanishes), and the whole block throws. A broken
 * block fails the page render in development and fails `next build`.
 */

export type Obj = Record<string, unknown>;

type TextRules = {
  optional?: boolean;
  max?: number;
  maxWords?: number;
};

const EM_DASH = /—/;

export class Reader {
  readonly problems: string[] = [];

  fail(path: string, message: string): void {
    this.problems.push(`${path}: ${message}`);
  }

  /** An object whose keys must all come from `keys`. */
  object(value: unknown, path: string, keys: readonly string[]): Obj | null {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      this.fail(path, "must be an object");
      return null;
    }
    for (const key of Object.keys(value)) {
      if (!keys.includes(key)) {
        this.fail(
          `${path}.${key}`,
          `unknown field (allowed: ${keys.join(", ")})`
        );
      }
    }
    return value as Obj;
  }

  /** A map of name to value, e.g. a frame's variables. Keys are free. */
  record(value: unknown, path: string): Obj | null {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      this.fail(path, "must be an object of name: value pairs");
      return null;
    }
    return value as Obj;
  }

  text(o: Obj, key: string, path: string, rules: TextRules & { optional: true }): string | undefined;
  text(o: Obj, key: string, path: string, rules?: TextRules): string;
  text(o: Obj, key: string, path: string, rules: TextRules = {}): string | undefined {
    const value = o[key];
    const at = `${path}.${key}`;
    if (value === undefined) {
      if (!rules.optional) this.fail(at, "is required");
      return rules.optional ? undefined : "";
    }
    return this.checkText(value, at, rules) ?? "";
  }

  /** Validate a bare string value (array items, map values). */
  checkText(value: unknown, at: string, rules: TextRules = {}): string | undefined {
    if (typeof value !== "string" || !value.trim()) {
      this.fail(at, "must be a non-empty string");
      return undefined;
    }
    const clean = value.trim();
    if (EM_DASH.test(clean)) {
      this.fail(at, "contains an em-dash; use a comma, colon or period");
    }
    if (rules.max !== undefined && Array.from(clean).length > rules.max) {
      this.fail(
        at,
        `is ${Array.from(clean).length} characters, the limit is ${rules.max}`
      );
    }
    if (rules.maxWords !== undefined) {
      const words = clean.split(/\s+/).length;
      if (words > rules.maxWords) {
        this.fail(at, `is ${words} words, the limit is ${rules.maxWords}`);
      }
    }
    return clean;
  }

  integer(
    o: Obj,
    key: string,
    path: string,
    rules: { min: number; max: number; optional?: boolean }
  ): number | undefined {
    const value = o[key];
    const at = `${path}.${key}`;
    if (value === undefined) {
      if (!rules.optional) this.fail(at, "is required");
      return undefined;
    }
    if (typeof value !== "number" || !Number.isInteger(value)) {
      this.fail(at, "must be a whole number");
      return undefined;
    }
    if (value < rules.min || value > rules.max) {
      this.fail(at, `must be between ${rules.min} and ${rules.max}`);
      return undefined;
    }
    return value;
  }

  boolean(o: Obj, key: string, path: string): boolean {
    const value = o[key];
    if (value === undefined) return false;
    if (typeof value !== "boolean") {
      this.fail(`${path}.${key}`, "must be true or false");
      return false;
    }
    return value;
  }

  oneOf<T extends string>(
    o: Obj,
    key: string,
    path: string,
    values: readonly T[],
    fallback?: T
  ): T {
    const value = o[key];
    const at = `${path}.${key}`;
    if (value === undefined) {
      if (fallback !== undefined) return fallback;
      this.fail(at, `is required (one of: ${values.join(", ")})`);
      return values[0];
    }
    if (typeof value !== "string" || !values.includes(value as T)) {
      this.fail(at, `must be one of: ${values.join(", ")}`);
      return fallback ?? values[0];
    }
    return value as T;
  }

  array(
    o: Obj,
    key: string,
    path: string,
    rules: { min: number; max: number; optional?: boolean }
  ): unknown[] {
    const value = o[key];
    const at = `${path}.${key}`;
    if (value === undefined) {
      if (!rules.optional) this.fail(at, "is required");
      return [];
    }
    if (!Array.isArray(value)) {
      this.fail(at, "must be an array");
      return [];
    }
    if (value.length < rules.min || value.length > rules.max) {
      this.fail(
        at,
        `has ${value.length} items, it needs ${rules.min} to ${rules.max}`
      );
    }
    return value;
  }

  /**
   * Java source, as one string with \n or as an array of lines. Indentation is
   * data here, so leading whitespace is kept; only trailing blank lines go.
   */
  code(
    o: Obj,
    key: string,
    path: string,
    rules: { maxLines: number; optional?: boolean }
  ): string | undefined {
    const value = o[key];
    const at = `${path}.${key}`;
    if (value === undefined) {
      if (!rules.optional) this.fail(at, "is required");
      return undefined;
    }
    let lines: string[];
    if (typeof value === "string") {
      lines = value.replace(/\r\n?/g, "\n").split("\n");
    } else if (
      Array.isArray(value) &&
      value.every((line) => typeof line === "string")
    ) {
      lines = value as string[];
    } else {
      this.fail(at, "must be a string or an array of lines");
      return undefined;
    }
    lines = lines.map((line) => line.replace(/\s+$/, ""));
    while (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
    while (lines.length > 0 && lines[0] === "") lines.shift();
    if (lines.length === 0) {
      this.fail(at, "is empty");
      return undefined;
    }
    if (lines.length > rules.maxLines) {
      this.fail(at, `is ${lines.length} lines, the limit is ${rules.maxLines}`);
    }
    if (lines.some((line) => /\t/.test(line))) {
      this.fail(at, "uses tabs; indent with spaces");
    }
    if (lines.some((line) => EM_DASH.test(line))) {
      this.fail(at, "contains an em-dash");
    }
    return lines.join("\n");
  }

  /** Throw one error listing every problem, if there were any. */
  done(): void {
    if (this.problems.length === 0) return;
    throw new Error(this.problems.map((p) => `  - ${p}`).join("\n"));
  }
}

export function parseJson(source: string): unknown {
  try {
    return JSON.parse(source);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`  - the block is not valid JSON (${message})`);
  }
}

export function lineCount(code: string): number {
  return code.split("\n").length;
}
