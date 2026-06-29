import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkSmartypants from "remark-smartypants";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypePrettyCode, { type Options as PrettyCodeOptions } from "rehype-pretty-code";
import rehypeStringify from "rehype-stringify";
import { visit } from "unist-util-visit";
import { toString as mdastToString } from "mdast-util-to-string";
import GithubSlugger from "github-slugger";
import type { Root } from "mdast";
import type { Root as HastRoot, Element, ElementContent } from "hast";
import { learnAssetDataUri } from "./course-assets";

export type Heading = {
  depth: 2 | 3;
  text: string;
  id: string;
};

/**
 * Wrap every table in a horizontally scrollable container so wide tables never
 * blow out the page width on small screens; they scroll within the column.
 */
function rehypeWrapTables() {
  return (tree: HastRoot) => {
    visit(tree, "element", (node: Element, index, parent) => {
      if (node.tagName !== "table" || !parent || typeof index !== "number")
        return;
      if (
        parent.type === "element" &&
        Array.isArray(parent.properties?.className) &&
        parent.properties.className.includes("table-wrap")
      ) {
        return;
      }
      parent.children[index] = {
        type: "element",
        tagName: "div",
        properties: { className: ["table-wrap"] },
        children: [node],
      };
    });
  };
}

/**
 * Turn ```mermaid fences into `<div class="mermaid">` carrying the raw source,
 * so the syntax highlighter leaves them alone and the client can render them as
 * real diagrams after hydration. Runs before rehype-pretty-code.
 */
function rehypeMermaid() {
  return (tree: HastRoot) => {
    visit(tree, "element", (node: Element, index, parent) => {
      if (node.tagName !== "pre" || !parent || typeof index !== "number") return;
      const code = node.children.find(
        (child): child is Element =>
          child.type === "element" && child.tagName === "code"
      );
      if (!code) return;
      const className = code.properties?.className;
      const classes = Array.isArray(className) ? className.map(String) : [];
      if (!classes.includes("language-mermaid")) return;

      const source = code.children
        .map((child) => (child.type === "text" ? child.value : ""))
        .join("");

      parent.children[index] = {
        type: "element",
        tagName: "div",
        properties: { className: ["mermaid"] },
        children: [{ type: "text", value: source }],
      };
    });
  };
}

type LessonCheckOption = {
  id: string;
  text: string;
  feedback: string;
};

function text(value: string): ElementContent {
  return { type: "text", value };
}

function element(
  tagName: string,
  properties: Element["properties"],
  children: ElementContent[] = []
): Element {
  return { type: "element", tagName, properties, children };
}

function stringValue(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function normalizeLessonCheckOption(
  raw: unknown,
  index: number
): LessonCheckOption | null {
  if (!raw || typeof raw !== "object") return null;

  const record = raw as Record<string, unknown>;
  const text = stringValue(record.text);
  if (!text) return null;

  return {
    id: stringValue(record.id) ?? String.fromCharCode(97 + index),
    text,
    feedback: stringValue(record.feedback) ?? "",
  };
}

function lessonCheckFromSource(source: string, count: number): Element | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(source);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== "object") return null;

  const record = parsed as Record<string, unknown>;
  const question = stringValue(record.question);
  const correctOptionId = stringValue(record.correctOptionId);
  const options = Array.isArray(record.options)
    ? record.options
        .map((option, index) => normalizeLessonCheckOption(option, index))
        .filter((option): option is LessonCheckOption => Boolean(option))
    : [];

  if (!question || !correctOptionId || options.length < 2) return null;
  if (!options.some((option) => option.id === correctOptionId)) return null;

  const label = stringValue(record.label) ?? "Quick check";
  const success =
    stringValue(record.success) ?? "Correct. You have the pattern.";
  const explanation =
    stringValue(record.explanation) ?? "Review the pattern above and try again.";
  const id = stringValue(record.id) ?? `lesson-check-${count}`;

  return element(
    "section",
    {
      className: ["lesson-check"],
      "data-check-id": id,
      "data-correct-option-id": correctOptionId,
      "data-success": success,
      "data-explanation": explanation,
    },
    [
      element("p", { className: ["lesson-check__label"] }, [text(label)]),
      element("p", { className: ["lesson-check__question"] }, [
        text(question),
      ]),
      element(
        "div",
        {
          className: ["lesson-check__options"],
          role: "group",
          "aria-label": question,
        },
        options.map((option) =>
          element(
            "button",
            {
              type: "button",
              className: ["lesson-check__option"],
              "data-option-id": option.id,
              "data-feedback": option.feedback,
              "aria-pressed": "false",
            },
            [
              element(
                "span",
                {
                  className: ["lesson-check__option-letter"],
                  "aria-hidden": "true",
                },
                [text(option.id.toUpperCase())]
              ),
              element(
                "span",
                { className: ["lesson-check__option-text"] },
                [text(option.text)]
              ),
            ]
          )
        )
      ),
      element(
        "div",
        {
          className: ["lesson-check__feedback"],
          role: "status",
          "aria-live": "polite",
          hidden: true,
        },
        [
          element("p", { className: ["lesson-check__feedback-title"] }),
          element("p", { className: ["lesson-check__feedback-body"] }),
        ]
      ),
      element("div", {
        className: ["lesson-check__confetti"],
        "aria-hidden": "true",
      }),
    ]
  );
}

/**
 * Turn ```lesson-check fences into small interactive lesson checks. The
 * client enhancer adds answer feedback and celebration without making the
 * whole Markdown renderer a client component.
 */
function rehypeLessonChecks() {
  return (tree: HastRoot) => {
    let count = 0;

    visit(tree, "element", (node: Element, index, parent) => {
      if (node.tagName !== "pre" || !parent || typeof index !== "number") return;

      const code = node.children.find(
        (child): child is Element =>
          child.type === "element" && child.tagName === "code"
      );
      if (!code) return;

      const className = code.properties?.className;
      const classes = Array.isArray(className) ? className.map(String) : [];
      if (!classes.includes("language-lesson-check")) return;

      const source = code.children
        .map((child) => (child.type === "text" ? child.value : ""))
        .join("");
      const lessonCheck = lessonCheckFromSource(source, count);
      if (!lessonCheck) return;

      count += 1;
      parent.children[index] = lessonCheck;
    });
  };
}

function rehypeInlineLearnAssets() {
  return (tree: HastRoot) => {
    visit(tree, "element", (node: Element) => {
      if (node.tagName !== "img") return;

      const src = node.properties?.src;
      if (typeof src !== "string") return;

      const dataUri = learnAssetDataUri(src);
      if (dataUri) {
        node.properties.src = dataUri;
      }
    });
  };
}

function recallLabel(href: string): string {
  const raw = href.slice("recall:".length).trim();
  if (!raw) return "hidden lesson text";

  try {
    return decodeURIComponent(raw).replace(/[-_]+/g, " ");
  } catch {
    return raw.replace(/[-_]+/g, " ");
  }
}

function recallIcon(): Element {
  return {
    type: "element",
    tagName: "svg",
    properties: {
      className: ["recall-reveal__icon"],
      viewBox: "0 0 20 20",
      fill: "none",
      "aria-hidden": "true",
    },
    children: [
      {
        type: "element",
        tagName: "path",
        properties: {
          d: "M3.5 16.5 12 8M11.2 2.5l.6 2.1 2.1.6-2.1.6-.6 2.1-.6-2.1-2.1-.6 2.1-.6.6-2.1ZM16 8.5l.4 1.2 1.2.4-1.2.4-.4 1.2-.4-1.2-1.2-.4 1.2-.4.4-1.2Z",
          stroke: "currentColor",
          strokeWidth: 1.5,
          strokeLinecap: "round",
          strokeLinejoin: "round",
        },
        children: [],
      },
    ],
  };
}

function rehypeRecallReveals() {
  return (tree: HastRoot) => {
    let count = 0;

    visit(tree, "element", (node: Element, index, parent) => {
      if (node.tagName !== "a" || !parent || typeof index !== "number") return;

      const href = node.properties?.href;
      if (typeof href !== "string" || !href.startsWith("recall:")) return;

      const id = `recall-answer-${count++}`;
      const label = recallLabel(href);

      parent.children[index] = {
        type: "element",
        tagName: "span",
        properties: {
          className: ["recall-reveal"],
          "data-revealed": "false",
        },
        children: [
          {
            type: "element",
            tagName: "span",
            properties: {
              id,
              className: ["recall-reveal__text"],
              "aria-hidden": "true",
            },
            children: node.children,
          },
          { type: "text", value: " " },
          {
            type: "element",
            tagName: "button",
            properties: {
              type: "button",
              className: ["recall-reveal__button"],
              "aria-controls": id,
              "aria-expanded": "false",
              "aria-label": `Reveal ${label}`,
            },
            children: [
              recallIcon(),
              {
                type: "element",
                tagName: "span",
                properties: { className: ["recall-reveal__button-text"] },
                children: [{ type: "text", value: "Reveal" }],
              },
            ],
          },
        ],
      };
    });
  };
}

const prettyCodeOptions: PrettyCodeOptions = {
  // Two real Shiki themes, emitted as CSS variables so the code block
  // follows the site theme. Calm, editorial palettes, not neon.
  theme: { light: "github-light", dark: "github-dark-dimmed" },
  // We paint the code surface ourselves in CSS for a cohesive look.
  keepBackground: false,
  defaultLang: { block: "text", inline: "text" },
};

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  // Curly quotes and ellipses only. Dash conversion is off on purpose so the
  // writing never produces em-dashes.
  .use(remarkSmartypants, { dashes: false })
  .use(remarkRehype)
  .use(rehypeSlug)
  .use(rehypeAutolinkHeadings, {
    behavior: "prepend",
    properties: {
      className: ["heading-anchor"],
      "aria-label": "Permalink to this section",
      tabIndex: -1,
    },
    // The glyph itself is drawn with CSS ::before so the anchor stays empty
    // and screen-reader friendly via aria-label.
    content: [],
  })
  .use(rehypeMermaid)
  .use(rehypeLessonChecks)
  .use(rehypeInlineLearnAssets)
  .use(rehypeRecallReveals)
  .use(rehypeWrapTables)
  .use(rehypePrettyCode, prettyCodeOptions)
  .use(rehypeStringify);

/** Render trusted Markdown (our own content files) to an HTML string. */
export async function renderMarkdown(markdown: string): Promise<string> {
  const file = await processor.process(markdown);
  return String(file);
}

/**
 * Collect h2/h3 headings for a table of contents. Slugs are generated with
 * the same algorithm rehype-slug uses, so anchors line up exactly.
 */
export function collectHeadings(markdown: string): Heading[] {
  const tree = unified().use(remarkParse).use(remarkGfm).parse(markdown) as Root;
  const slugger = new GithubSlugger();
  const headings: Heading[] = [];

  visit(tree, "heading", (node) => {
    if (node.depth !== 2 && node.depth !== 3) return;
    const text = mdastToString(node).trim();
    if (!text) return;
    headings.push({ depth: node.depth, text, id: slugger.slug(text) });
  });

  return headings;
}
