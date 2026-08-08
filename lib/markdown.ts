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

type VoicePracticeBlock = {
  id: string;
  label: string;
  title: string;
  text: string;
  meaning?: string;
  tip?: string;
  lang: string;
  accepted: string[];
};

type LessonFigureBlock = {
  src: string;
  alt: string;
  caption?: string;
  width: number;
  height: number;
  tone: "brick" | "gold" | "green" | "blue";
};

type AgentSystemKind = "chatbot" | "workflow" | "agent";

type AgentSystemMapItem = {
  kind: AgentSystemKind;
  title: string;
  summary: string;
  description: string;
  signal: string;
  route: string[];
};

type AgentLoopPhase = "perceive" | "decide" | "act" | "observe" | "finish";

type AgentLoopStep = {
  phase: AgentLoopPhase;
  title: string;
  body: string;
  detail?: string;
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

function figureDimension(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isInteger(value)) return null;
  return value >= 1 && value <= 4096 ? value : null;
}

function lessonFigureFromSource(source: string, count: number): Element | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(source);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== "object") return null;

  const record = parsed as Record<string, unknown>;
  const src = stringValue(record.src);
  const alt = stringValue(record.alt);
  const width = figureDimension(record.width);
  const height = figureDimension(record.height);

  // Lesson figures are trusted project assets, never remote or data URLs.
  if (
    !src ||
    !src.startsWith("/learn-assets/") ||
    !/^\/[a-z0-9/_-]+\.(?:avif|jpe?g|png|webp)$/i.test(src) ||
    !alt ||
    !width ||
    !height
  ) {
    return null;
  }

  const caption = stringValue(record.caption) ?? undefined;
  const toneValue = stringValue(record.tone);
  const tone: LessonFigureBlock["tone"] =
    toneValue === "gold" ||
    toneValue === "green" ||
    toneValue === "blue"
      ? toneValue
      : "brick";
  const captionId = caption ? `lesson-figure-caption-${count}` : undefined;
  const figure: LessonFigureBlock = {
    src,
    alt,
    caption,
    width,
    height,
    tone,
  };

  return element(
    "figure",
    {
      className: ["lesson-figure", `lesson-figure--${figure.tone}`],
    },
    [
      element(
        "img",
        {
          className: ["lesson-figure__image"],
          src: figure.src,
          alt: figure.alt,
          width: figure.width,
          height: figure.height,
          loading: "lazy",
          decoding: "async",
          ...(captionId ? { "aria-describedby": captionId } : {}),
        },
        []
      ),
      ...(figure.caption
        ? [
            element(
              "figcaption",
              { id: captionId, className: ["lesson-figure__caption"] },
              [text(figure.caption)]
            ),
          ]
        : []),
    ]
  );
}

function agentSystemKind(value: unknown): AgentSystemKind | null {
  return value === "chatbot" || value === "workflow" || value === "agent"
    ? value
    : null;
}

function normalizeAgentSystemItem(raw: unknown): AgentSystemMapItem | null {
  if (!raw || typeof raw !== "object") return null;

  const record = raw as Record<string, unknown>;
  const kind = agentSystemKind(record.kind);
  const title = stringValue(record.title);
  const summary = stringValue(record.summary);
  const description = stringValue(record.description);
  const signal = stringValue(record.signal);
  const route = stringArrayValue(record.route).slice(0, 6);

  if (
    !kind ||
    !title ||
    !summary ||
    !description ||
    !signal ||
    route.length < 2
  ) {
    return null;
  }

  return { kind, title, summary, description, signal, route };
}

function agentRouteChildren(route: string[]): ElementContent[] {
  const children: ElementContent[] = [];

  route.forEach((step, index) => {
    if (index > 0) {
      children.push(
        element(
          "span",
          { className: ["agent-system-map__arrow"], "aria-hidden": "true" },
          [text(index === route.length - 1 ? "→" : "›")]
        )
      );
    }
    children.push(
      element(
        "span",
        { className: ["agent-system-map__route-step"], role: "listitem" },
        [text(step)]
      )
    );
  });

  return children;
}

function agentSystemMapFromSource(source: string, count: number): Element | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(source);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== "object") return null;

  const record = parsed as Record<string, unknown>;
  const items = Array.isArray(record.items)
    ? record.items
        .map(normalizeAgentSystemItem)
        .filter((item): item is AgentSystemMapItem => Boolean(item))
        .slice(0, 4)
    : [];
  if (items.length < 2) return null;

  const label = stringValue(record.label) ?? "Control flow, side by side";
  const title = stringValue(record.title) ?? "Who chooses the next step?";
  const instruction =
    stringValue(record.instruction) ?? "Choose a system to inspect its path.";
  const blockId = `agent-system-map-${count}`;

  return element(
    "section",
    {
      className: ["agent-system-map", "agent-concept-lab"],
      "data-agent-system-map": "true",
      "data-active-system": "0",
      "aria-label": title,
    },
    [
      element("div", { className: ["agent-system-map__header"] }, [
        element("p", { className: ["agent-system-map__label"] }, [text(label)]),
        element("p", { className: ["agent-system-map__title"] }, [text(title)]),
        element("p", { className: ["agent-system-map__instruction"] }, [
          text(instruction),
        ]),
      ]),
      element(
        "div",
        {
          className: ["agent-system-map__choices"],
          role: "group",
          "aria-label": "Systems to compare",
        },
        items.map((item, index) =>
          element(
            "button",
            {
              type: "button",
              className: ["agent-system-map__choice"],
              "data-agent-system-choice": String(index),
              "data-kind": item.kind,
              "aria-pressed": String(index === 0),
              "aria-controls": `${blockId}-panel-${index}`,
            },
            [
              element(
                "span",
                { className: ["agent-system-map__choice-number"], "aria-hidden": "true" },
                [text(String(index + 1).padStart(2, "0"))]
              ),
              element("span", { className: ["agent-system-map__choice-copy"] }, [
                element("span", { className: ["agent-system-map__choice-title"] }, [
                  text(item.title),
                ]),
                element("span", { className: ["agent-system-map__choice-summary"] }, [
                  text(item.summary),
                ]),
              ]),
            ]
          )
        )
      ),
      element(
        "div",
        { className: ["agent-system-map__panels"] },
        items.map((item, index) =>
          element(
            "div",
            {
              id: `${blockId}-panel-${index}`,
              className: ["agent-system-map__panel"],
              "data-agent-system-panel": String(index),
              "data-kind": item.kind,
              hidden: index !== 0,
            },
            [
              element("p", { className: ["agent-system-map__description"] }, [
                text(item.description),
              ]),
              element(
                "div",
                {
                  className: ["agent-system-map__route"],
                  role: "list",
                  "aria-label": `${item.title} control path`,
                },
                agentRouteChildren(item.route)
              ),
              element("p", { className: ["agent-system-map__signal"] }, [
                element("strong", {}, [text("The tell:")]),
                text(` ${item.signal}`),
              ]),
            ]
          )
        )
      ),
    ]
  );
}

function agentLoopPhase(value: unknown): AgentLoopPhase | null {
  return value === "perceive" ||
    value === "decide" ||
    value === "act" ||
    value === "observe" ||
    value === "finish"
    ? value
    : null;
}

function normalizeAgentLoopStep(raw: unknown): AgentLoopStep | null {
  if (!raw || typeof raw !== "object") return null;

  const record = raw as Record<string, unknown>;
  const phase = agentLoopPhase(record.phase);
  const title = stringValue(record.title);
  const body = stringValue(record.body);
  if (!phase || !title || !body) return null;

  return {
    phase,
    title,
    body,
    detail: stringValue(record.detail) ?? undefined,
  };
}

function agentLoopFromSource(source: string, count: number): Element | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(source);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== "object") return null;

  const record = parsed as Record<string, unknown>;
  const goal = stringValue(record.goal);
  const steps = Array.isArray(record.steps)
    ? record.steps
        .map(normalizeAgentLoopStep)
        .filter((step): step is AgentLoopStep => Boolean(step))
        .slice(0, 10)
    : [];
  if (!goal || steps.length < 3) return null;

  const label = stringValue(record.label) ?? "Interactive execution trace";
  const title = stringValue(record.title) ?? "Walk through the loop";
  const blockId = `agent-loop-${count}`;

  return element(
    "section",
    {
      className: ["agent-loop", "agent-concept-lab"],
      "data-agent-loop": "true",
      "data-active-step": "0",
      "data-active-phase": steps[0].phase,
      "data-step-count": String(steps.length),
      "aria-label": title,
    },
    [
      element("div", { className: ["agent-loop__header"] }, [
        element("p", { className: ["agent-loop__label"] }, [text(label)]),
        element("p", { className: ["agent-loop__title"] }, [text(title)]),
        element("p", { className: ["agent-loop__goal"] }, [
          element("span", { className: ["agent-loop__goal-label"] }, [
            text("Goal"),
          ]),
          text(` ${goal}`),
        ]),
      ]),
      element(
        "ol",
        { className: ["agent-loop__rail"], "aria-label": "Execution steps" },
        steps.map((step, index) =>
          element("li", { className: ["agent-loop__rail-item"] }, [
            element(
              "button",
              {
                id: `${blockId}-step-${index}`,
                type: "button",
                className: ["agent-loop__step"],
                "data-agent-loop-step": String(index),
                "data-phase": step.phase,
                "aria-current": index === 0 ? "step" : undefined,
                "aria-controls": `${blockId}-panel-${index}`,
                "aria-label": `Step ${index + 1}: ${step.phase}, ${step.title}`,
              },
              [
                element(
                  "span",
                  { className: ["agent-loop__step-number"], "aria-hidden": "true" },
                  [text(String(index + 1).padStart(2, "0"))]
                ),
                element("span", { className: ["agent-loop__step-phase"] }, [
                  text(step.phase),
                ]),
              ]
            ),
          ])
        )
      ),
      element(
        "div",
        { className: ["agent-loop__panels"], "aria-live": "polite" },
        steps.map((step, index) =>
          element(
            "div",
            {
              id: `${blockId}-panel-${index}`,
              className: ["agent-loop__panel"],
              "data-agent-loop-panel": String(index),
              "data-phase": step.phase,
              "aria-labelledby": `${blockId}-step-${index}`,
              hidden: index !== 0,
            },
            [
              element("div", { className: ["agent-loop__panel-marker"], "aria-hidden": "true" }, [
                text(String(index + 1).padStart(2, "0")),
              ]),
              element("div", { className: ["agent-loop__panel-copy"] }, [
                element("p", { className: ["agent-loop__panel-phase"] }, [
                  text(step.phase),
                ]),
                element("p", { className: ["agent-loop__panel-title"] }, [
                  text(step.title),
                ]),
                element("p", { className: ["agent-loop__panel-body"] }, [
                  text(step.body),
                ]),
                ...(step.detail
                  ? [
                      element("p", { className: ["agent-loop__panel-detail"] }, [
                        text(step.detail),
                      ]),
                    ]
                  : []),
              ]),
            ]
          )
        )
      ),
      element("div", { className: ["agent-loop__footer"] }, [
        element("p", { className: ["agent-loop__status"], role: "status" }, [
          text(`Step 1 of ${steps.length}: ${steps[0].phase}`),
        ]),
        element("div", { className: ["agent-loop__controls"] }, [
          element(
            "button",
            {
              type: "button",
              className: ["agent-loop__control", "agent-loop__control--quiet"],
              "data-agent-loop-action": "reset",
            },
            [text("Reset")]
          ),
          element(
            "button",
            {
              type: "button",
              className: ["agent-loop__control", "agent-loop__control--next"],
              "data-agent-loop-action": "next",
            },
            [text("Next step")]
          ),
        ]),
      ]),
    ]
  );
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

function stringArrayValue(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => stringValue(item))
    .filter((item): item is string => Boolean(item));
}

function voiceIcon(kind: "play" | "slow" | "mic" | "hide" | "show"): Element {
  const paths: Record<typeof kind, string[]> = {
    play: [
      "M5 9v6h4l5 4V5L9 9H5Z",
      "M16 9.5c1 .8 1.5 1.6 1.5 2.5S17 13.7 16 14.5",
    ],
    slow: [
      "M5 9v6h4l5 4V5L9 9H5Z",
      "M18.5 8.5a5 5 0 0 1 0 7",
      "M19 12h1.5",
    ],
    mic: [
      "M12 4a3 3 0 0 0-3 3v4a3 3 0 0 0 6 0V7a3 3 0 0 0-3-3Z",
      "M6.5 10.5a5.5 5.5 0 0 0 11 0",
      "M12 16v4",
      "M9 20h6",
    ],
    hide: [
      "M3 3l18 18",
      "M10.7 5.2A9.7 9.7 0 0 1 12 5c6 0 9.5 7 9.5 7a16.7 16.7 0 0 1-2.1 2.8",
      "M6.1 6.8A16.8 16.8 0 0 0 2.5 12S6 19 12 19a9.7 9.7 0 0 0 4.1-.9",
      "M9.9 9.9a3 3 0 0 0 4.2 4.2",
    ],
    show: [
      "M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z",
      "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
    ],
  };

  return element(
    "svg",
    {
      className: ["voice-practice__button-icon"],
      viewBox: "0 0 24 24",
      fill: "none",
      "aria-hidden": "true",
    },
    paths[kind].map((d) =>
      element("path", {
        d,
        stroke: "currentColor",
        strokeWidth: 1.8,
        strokeLinecap: "round",
        strokeLinejoin: "round",
      })
    )
  );
}

function voicePracticeFromSource(
  source: string,
  count: number
): Element | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(source);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== "object") return null;

  const record = parsed as Record<string, unknown>;
  const practiceText = stringValue(record.text);
  if (!practiceText) return null;

  const accepted = stringArrayValue(record.accepted);
  const block: VoicePracticeBlock = {
    id: stringValue(record.id) ?? `voice-practice-${count}`,
    label: stringValue(record.label) ?? "Pronunciation practice",
    title: stringValue(record.title) ?? "Listen, then say it",
    text: practiceText,
    meaning: stringValue(record.meaning) ?? undefined,
    tip: stringValue(record.tip) ?? undefined,
    lang: stringValue(record.lang) ?? "de-DE",
    accepted: accepted.includes(practiceText)
      ? accepted
      : [practiceText, ...accepted],
  };

  return element(
    "section",
    {
      className: ["voice-practice"],
      "data-voice-id": block.id,
      "data-voice-text": block.text,
      "data-voice-lang": block.lang,
      "data-voice-accepted": JSON.stringify(block.accepted),
      "data-voice-state": "idle",
    },
    [
      element(
        "button",
        {
          type: "button",
          className: ["voice-practice__hide"],
          "data-voice-action": "hide",
          "aria-label": "Hide this pronunciation practice",
          "aria-expanded": "true",
          title: "Hide this pronunciation practice",
        },
        [voiceIcon("hide")]
      ),
      element(
        "div",
        { className: ["voice-practice__meter"], "aria-hidden": "true" },
        [0, 1, 2, 3, 4].map((index) =>
          element("span", {
            style: `--voice-bar-index:${index}`,
          })
        )
      ),
      element("div", { className: ["voice-practice__content"] }, [
        element("p", { className: ["voice-practice__label"] }, [
          text(block.label),
        ]),
        element("p", { className: ["voice-practice__title"] }, [
          text(block.title),
        ]),
        element(
          "p",
          {
            className: ["voice-practice__target"],
            lang: block.lang,
          },
          [text(block.text)]
        ),
        ...(block.meaning
          ? [
              element("p", { className: ["voice-practice__meaning"] }, [
                text(block.meaning),
              ]),
            ]
          : []),
        ...(block.tip
          ? [
              element("p", { className: ["voice-practice__tip"] }, [
                text(block.tip),
              ]),
            ]
          : []),
        element("div", { className: ["voice-practice__controls"] }, [
          element(
            "button",
            {
              type: "button",
              className: [
                "voice-practice__button",
                "voice-practice__button--primary",
              ],
              "data-voice-action": "speak",
            },
            [voiceIcon("play"), element("span", {}, [text("Listen")])]
          ),
          element(
            "button",
            {
              type: "button",
              className: ["voice-practice__button"],
              "data-voice-action": "slow",
            },
            [voiceIcon("slow"), element("span", {}, [text("Slow")])]
          ),
          element(
            "button",
            {
              type: "button",
              className: [
                "voice-practice__button",
                "voice-practice__button--mic",
              ],
              "data-voice-action": "dictate",
            },
            [voiceIcon("mic"), element("span", {}, [text("Speak")])]
          ),
        ]),
        element(
          "p",
          {
            className: ["voice-practice__status"],
            role: "status",
            "aria-live": "polite",
          },
          [text("Ready for listening and speaking practice.")]
        ),
        element(
          "p",
          {
            className: ["voice-practice__heard"],
            hidden: true,
          },
          [
            element("span", { className: ["voice-practice__heard-label"] }, [
              text("Heard"),
            ]),
            text(" "),
            element("span", { className: ["voice-practice__heard-text"] }),
          ]
        ),
        element(
          "div",
          {
            className: ["voice-practice__feedback"],
            role: "status",
            "aria-live": "polite",
            hidden: true,
          },
          [
            element("p", { className: ["voice-practice__feedback-title"] }),
            element("p", { className: ["voice-practice__feedback-body"] }),
            element("div", { className: ["voice-practice__feedback-grid"] }, [
              element("div", { className: ["voice-practice__feedback-row"] }, [
                element(
                  "span",
                  { className: ["voice-practice__feedback-label"] },
                  [text("Target")]
                ),
                element("span", {
                  className: [
                    "voice-practice__feedback-chips",
                    "voice-practice__feedback-expected",
                  ],
                }),
              ]),
              element("div", { className: ["voice-practice__feedback-row"] }, [
                element(
                  "span",
                  { className: ["voice-practice__feedback-label"] },
                  [text("Heard")]
                ),
                element("span", {
                  className: [
                    "voice-practice__feedback-chips",
                    "voice-practice__feedback-heard",
                  ],
                }),
              ]),
            ]),
          ]
        ),
      ]),
      element(
        "div",
        { className: ["voice-practice__hidden"], hidden: true },
        [
          element("span", { className: ["voice-practice__hidden-label"] }, [
            text("Pronunciation practice hidden"),
          ]),
          element(
            "button",
            {
              type: "button",
              className: ["voice-practice__restore"],
              "data-voice-action": "show",
            },
            [voiceIcon("show"), element("span", {}, [text("Show")])]
          ),
        ]
      ),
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

/**
 * Turn the AI-agent lesson's data fences into semantic, server-rendered
 * teaching visuals. A tiny client enhancer only switches the already-rendered
 * panels, so the lesson remains readable before hydration and in print.
 */
function rehypeAgentConceptLabs() {
  return (tree: HastRoot) => {
    let systemMapCount = 0;
    let loopCount = 0;

    visit(tree, "element", (node: Element, index, parent) => {
      if (node.tagName !== "pre" || !parent || typeof index !== "number") return;

      const code = node.children.find(
        (child): child is Element =>
          child.type === "element" && child.tagName === "code"
      );
      if (!code) return;

      const className = code.properties?.className;
      const classes = Array.isArray(className) ? className.map(String) : [];
      const isSystemMap = classes.includes("language-agent-system-map");
      const isAgentLoop = classes.includes("language-agent-loop");
      if (!isSystemMap && !isAgentLoop) return;

      const source = code.children
        .map((child) => (child.type === "text" ? child.value : ""))
        .join("");
      const block = isSystemMap
        ? agentSystemMapFromSource(source, systemMapCount)
        : agentLoopFromSource(source, loopCount);
      if (!block) return;

      if (isSystemMap) systemMapCount += 1;
      else loopCount += 1;
      parent.children[index] = block;
    });
  };
}

/**
 * Turn ```voice-practice fences into reusable pronunciation and dictation
 * cards. The browser-only speech work stays in a tiny client enhancer.
 */
function rehypeVoicePractices() {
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
      if (!classes.includes("language-voice-practice")) return;

      const source = code.children
        .map((child) => (child.type === "text" ? child.value : ""))
        .join("");
      const voicePractice = voicePracticeFromSource(source, count);
      if (!voicePractice) return;

      count += 1;
      parent.children[index] = voicePractice;
    });
  };
}

/**
 * Turn ```lesson-figure fences into accessible, layout-stable lesson art.
 * Images stay as versioned static assets so the browser can cache and lazy-load
 * them instead of receiving large image data inside the lesson HTML.
 */
function rehypeLessonFigures() {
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
      if (!classes.includes("language-lesson-figure")) return;

      const source = code.children
        .map((child) => (child.type === "text" ? child.value : ""))
        .join("");
      const figure = lessonFigureFromSource(source, count);
      if (!figure) return;

      count += 1;
      parent.children[index] = figure;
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
  .use(rehypeAgentConceptLabs)
  .use(rehypeLessonChecks)
  .use(rehypeVoicePractices)
  .use(rehypeLessonFigures)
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
