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

export function fenceSource(
  node: Element
): { classes: string[]; source: string } | null {
  if (node.tagName !== "pre") return null;

  const code = node.children.find(
    (child): child is Element =>
      child.type === "element" && child.tagName === "code"
  );
  if (!code) return null;

  const className = code.properties?.className;
  const classes = Array.isArray(className) ? className.map(String) : [];
  const source = code.children
    .map((child) => (child.type === "text" ? child.value : ""))
    .join("");

  return { classes, source };
}
