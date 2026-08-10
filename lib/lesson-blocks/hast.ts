import type { Element, ElementContent } from "hast";

export function text(value: string): ElementContent {
  return { type: "text", value };
}

export function element(
  tagName: string,
  properties: Element["properties"],
  children: ElementContent[] = []
): Element {
  return { type: "element", tagName, properties, children };
}

export function stringValue(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function stringArrayValue(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => stringValue(item))
    .filter((item): item is string => Boolean(item));
}

export function boundedInteger(
  value: unknown,
  minimum: number,
  maximum: number
): number | null {
  if (typeof value !== "number" || !Number.isInteger(value)) return null;
  return value >= minimum && value <= maximum ? value : null;
}
