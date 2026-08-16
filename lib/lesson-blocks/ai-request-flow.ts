import type { Element, ElementContent, Root as HastRoot } from "hast";
import { visit } from "unist-util-visit";
import { element, fenceSource, stringValue, text } from "./hast";

type AnswerPath = {
  draft: string;
  evaluation: string;
  review: string;
  outcome: string;
};

type ToolPath = {
  proposal: string;
  gate: string;
  action: string;
  observation: string;
};

type AiRequestFlow = {
  label: string;
  title: string;
  question: string;
  prompt: string;
  boundary: string;
  context: string[];
  modelLayers: string[];
  answer: AnswerPath;
  tool: ToolPath;
  takeaway: string;
};

type IconKind =
  | "context"
  | "model"
  | "decision"
  | "draft"
  | "evaluation"
  | "review"
  | "outcome"
  | "proposal"
  | "gate"
  | "tool"
  | "observation"
  | "return";

function recordValue(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function boundedText(value: unknown, maximum: number): string | null {
  const copy = stringValue(value);
  return copy && copy.length <= maximum ? copy : null;
}

function boundedTextList(
  value: unknown,
  minimum: number,
  maximum: number,
  itemMaximum: number
): string[] | null {
  if (!Array.isArray(value) || value.length < minimum || value.length > maximum) {
    return null;
  }

  const items = value.map((item) => boundedText(item, itemMaximum));
  return items.some((item) => !item) ? null : (items as string[]);
}

function answerPathValue(value: unknown): AnswerPath | null {
  const record = recordValue(value);
  if (!record) return null;

  const draft = boundedText(record.draft, 180);
  const evaluation = boundedText(record.evaluation, 180);
  const review = boundedText(record.review, 180);
  const outcome = boundedText(record.outcome, 180);

  return draft && evaluation && review && outcome
    ? { draft, evaluation, review, outcome }
    : null;
}

function toolPathValue(value: unknown): ToolPath | null {
  const record = recordValue(value);
  if (!record) return null;

  const proposal = boundedText(record.proposal, 180);
  const gate = boundedText(record.gate, 180);
  const action = boundedText(record.action, 180);
  const observation = boundedText(record.observation, 180);

  return proposal && gate && action && observation
    ? { proposal, gate, action, observation }
    : null;
}

function aiRequestFlowValue(value: unknown): AiRequestFlow | null {
  const record = recordValue(value);
  if (!record) return null;

  const label = boundedText(record.label, 80);
  const title = boundedText(record.title, 140);
  const question = boundedText(record.question, 200);
  const prompt = boundedText(record.prompt, 260);
  const boundary = boundedText(record.boundary, 180);
  const context = boundedTextList(record.context, 2, 5, 56);
  const modelLayers = boundedTextList(record.modelLayers, 2, 6, 42);
  const answer = answerPathValue(record.answer);
  const tool = toolPathValue(record.tool);
  const takeaway = boundedText(record.takeaway, 280);

  return label &&
    title &&
    question &&
    prompt &&
    boundary &&
    context &&
    modelLayers &&
    answer &&
    tool &&
    takeaway
    ? {
        label,
        title,
        question,
        prompt,
        boundary,
        context,
        modelLayers,
        answer,
        tool,
        takeaway,
      }
    : null;
}

function icon(kind: IconKind, className: string): Element {
  const shared = {
    className: [className],
    viewBox: "0 0 24 24",
    width: 24,
    height: 24,
    fill: "none",
    stroke: "currentColor",
    "stroke-width": 1.7,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    focusable: "false",
    "aria-hidden": "true",
  };

  let children: ElementContent[];

  switch (kind) {
    case "context":
      children = [
        element("rect", { x: 4, y: 5, width: 12, height: 14, rx: 2 }),
        element("path", { d: "M8 2h12v14M7 9h6M7 13h6" }),
      ];
      break;
    case "model":
      children = [
        element("circle", { cx: 12, cy: 12, r: 3.2 }),
        element("circle", { cx: 5, cy: 6, r: 1.6 }),
        element("circle", { cx: 19, cy: 6, r: 1.6 }),
        element("circle", { cx: 5, cy: 18, r: 1.6 }),
        element("circle", { cx: 19, cy: 18, r: 1.6 }),
        element("path", { d: "m7 7.4 2.7 2.3m4.6 0L17 7.4M7 16.6l2.7-2.3m4.6 0 2.7 2.3" }),
      ];
      break;
    case "decision":
      children = [
        element("path", { d: "M4 12h6a4 4 0 0 0 4-4V5" }),
        element("path", { d: "M14 19v-3a4 4 0 0 0-4-4" }),
        element("path", { d: "m11 6 3-3 3 3M11 18l3 3 3-3" }),
      ];
      break;
    case "draft":
      children = [
        element("path", { d: "M5 3h9l4 4v14H5zM14 3v5h4" }),
        element("path", { d: "m8 16 5.7-5.7 2 2L10 18l-2 .5z" }),
      ];
      break;
    case "evaluation":
      children = [
        element("path", { d: "M12 3 19 6v5c0 4.7-2.8 8-7 10-4.2-2-7-5.3-7-10V6z" }),
        element("path", { d: "m9 12 2 2 4-4" }),
      ];
      break;
    case "review":
      children = [
        element("circle", { cx: 9, cy: 8, r: 3 }),
        element("path", { d: "M3.5 19c.6-3.2 2.4-5 5.5-5 2 0 3.5.8 4.5 2.2" }),
        element("path", { d: "m15 17 2 2 4-5" }),
      ];
      break;
    case "outcome":
      children = [
        element("path", { d: "M4 5h10l6 6-9 9-7-7z" }),
        element("circle", { cx: 8, cy: 9, r: 1.2 }),
        element("path", { d: "m11.5 14 1.8 1.8 3.5-4" }),
      ];
      break;
    case "proposal":
      children = [
        element("path", { d: "M8 5H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3M16 5h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-3" }),
        element("path", { d: "m10 8-3 4 3 4m4-8 3 4-3 4" }),
      ];
      break;
    case "gate":
      children = [
        element("path", { d: "M12 3 19 6v5c0 4.7-2.8 8-7 10-4.2-2-7-5.3-7-10V6z" }),
        element("rect", { x: 9, y: 10, width: 6, height: 5, rx: 1 }),
        element("path", { d: "M10.5 10V8.8a1.5 1.5 0 0 1 3 0V10" }),
      ];
      break;
    case "tool":
      children = [
        element("path", { d: "M4 7h16v13H4zM7 4h10v3" }),
        element("circle", { cx: 10, cy: 13, r: 2.5 }),
        element("path", { d: "m12 15 2.5 2.5M15 11h2" }),
      ];
      break;
    case "observation":
      children = [
        element("path", { d: "M5 3h10l4 4v14H5zM15 3v5h4" }),
        element("path", { d: "M8 12h8M8 16h5" }),
        element("circle", { cx: 8, cy: 8, r: 1 }),
      ];
      break;
    case "return":
      children = [
        element("path", { d: "M20 18H9a6 6 0 0 1-6-6V6" }),
        element("path", { d: "m1 9 2-3 3 3" }),
      ];
      break;
    default:
      children = [element("circle", { cx: 12, cy: 12, r: 8 })];
  }

  return element("svg", shared, children);
}

function chipList(items: string[], label: string): Element {
  return element(
    "ul",
    { className: ["ai-request-flow__chips"], "aria-label": label },
    items.map((item) =>
      element("li", { className: ["ai-request-flow__chip"] }, [text(item)])
    )
  );
}

function coreStage(
  index: number,
  kind: "context" | "model" | "decision",
  owner: string,
  title: string,
  detail: string,
  extra?: Element
): Element {
  return element(
    "li",
    {
      className: ["ai-request-flow__core-stage"],
      "data-stage-kind": kind,
    },
    [
      element("div", { className: ["ai-request-flow__stage-topline"] }, [
        element("span", { className: ["ai-request-flow__stage-icon"] }, [
          icon(kind, "ai-request-flow__icon"),
        ]),
        element("span", { className: ["ai-request-flow__stage-number"] }, [
          text(String(index).padStart(2, "0")),
        ]),
        element("span", { className: ["ai-request-flow__owner"] }, [
          text(owner),
        ]),
      ]),
      element("h4", { className: ["ai-request-flow__stage-title"] }, [
        text(title),
      ]),
      element("p", { className: ["ai-request-flow__stage-detail"] }, [
        text(detail),
      ]),
      ...(extra ? [extra] : []),
    ]
  );
}

function routeStage(
  index: number,
  kind: IconKind,
  owner: string,
  title: string,
  detail: string
): Element {
  return element(
    "li",
    {
      className: ["ai-request-flow__route-stage"],
      "data-stage-kind": kind,
    },
    [
      element("span", { className: ["ai-request-flow__route-icon"] }, [
        icon(kind, "ai-request-flow__icon"),
      ]),
      element("div", { className: ["ai-request-flow__route-copy"] }, [
        element("div", { className: ["ai-request-flow__route-meta"] }, [
          element("span", { className: ["ai-request-flow__stage-number"] }, [
            text(String(index).padStart(2, "0")),
          ]),
          element("span", { className: ["ai-request-flow__owner"] }, [
            text(owner),
          ]),
        ]),
        element("h5", { className: ["ai-request-flow__route-title"] }, [
          text(title),
        ]),
        element("p", { className: ["ai-request-flow__route-detail"] }, [
          text(detail),
        ]),
      ]),
    ]
  );
}

function routeSection(
  route: "answer" | "tool",
  label: string,
  title: string,
  description: string,
  stages: Element[]
): Element {
  return element(
    "section",
    {
      className: ["ai-request-flow__route"],
      "data-route": route,
      "aria-label": title,
    },
    [
      element("header", { className: ["ai-request-flow__route-header"] }, [
        element("span", { className: ["ai-request-flow__route-label"] }, [
          text(label),
        ]),
        element("div", {}, [
          element("h4", { className: ["ai-request-flow__route-heading"] }, [
            text(title),
          ]),
          element("p", { className: ["ai-request-flow__route-description"] }, [
            text(description),
          ]),
        ]),
      ]),
      element(
        "ol",
        { className: ["ai-request-flow__route-list"] },
        stages
      ),
    ]
  );
}

function aiRequestFlowFromSource(source: string, count: number): Element | null {
  let value: unknown;
  try {
    value = JSON.parse(source);
  } catch {
    return null;
  }

  const flow = aiRequestFlowValue(value);
  if (!flow) return null;

  const blockId = `ai-request-flow-${count}`;
  const titleId = `${blockId}-title`;
  const questionId = `${blockId}-question`;
  const captionId = `${blockId}-caption`;
  const contextChips = chipList(flow.context, "Context packet contents");
  const modelChips = chipList(flow.modelLayers, "Model capabilities used in this pass");

  const answerStages = [
    routeStage(1, "draft", "Model", "Draft with uncertainty", flow.answer.draft),
    routeStage(2, "evaluation", "Host", "Policy and evaluation", flow.answer.evaluation),
    routeStage(3, "review", "Human", "Human review", flow.answer.review),
    routeStage(4, "outcome", "Outcome", "Approve or revise", flow.answer.outcome),
  ];

  const toolStages = [
    routeStage(1, "proposal", "Model", "Structured tool request", flow.tool.proposal),
    routeStage(2, "gate", "Host", "Schema and permission gate", flow.tool.gate),
    routeStage(3, "tool", "Runtime", "Read-only archive search", flow.tool.action),
    routeStage(4, "observation", "Tool response", "Observation with provenance", flow.tool.observation),
  ];

  return element(
    "figure",
    {
      className: ["ai-request-flow"],
      "aria-labelledby": titleId,
      "aria-describedby": `${questionId} ${captionId}`,
    },
    [
      element("header", { className: ["ai-request-flow__header"] }, [
        element("div", { className: ["ai-request-flow__header-copy"] }, [
          element("p", { className: ["ai-request-flow__label"] }, [
            text(flow.label),
          ]),
          element("h3", { id: titleId, className: ["ai-request-flow__title"] }, [
            text(flow.title),
          ]),
          element(
            "p",
            { id: questionId, className: ["ai-request-flow__question"] },
            [text(flow.question)]
          ),
        ]),
        element(
          "ul",
          { className: ["ai-request-flow__legend"], "aria-label": "Owner legend" },
          [
            ["application", "Application"],
            ["model", "Model"],
            ["runtime", "Runtime"],
            ["human", "Human"],
          ].map(([kind, owner]) =>
            element("li", { "data-owner-kind": kind }, [
              element("span", { "aria-hidden": "true" }),
              text(owner),
            ])
          )
        ),
      ]),
      element("div", { className: ["ai-request-flow__canvas"] }, [
        element("dl", { className: ["ai-request-flow__brief"] }, [
          element("div", { className: ["ai-request-flow__brief-item"] }, [
            element("dt", {}, [text("Human goal")]),
            element("dd", {}, [text(flow.prompt)]),
          ]),
          element("div", { className: ["ai-request-flow__brief-item"] }, [
            element("dt", {}, [text("Non-negotiable boundary")]),
            element("dd", {}, [text(flow.boundary)]),
          ]),
        ]),
        element(
          "ol",
          {
            className: ["ai-request-flow__core"],
            "aria-label": "From request context to a proposed next step",
          },
          [
            coreStage(
              1,
              "context",
              "Application",
              "Assemble the context packet",
              "The host gathers request-local evidence and records where each item came from.",
              contextChips
            ),
            coreStage(
              2,
              "model",
              "Model",
              "Run a multimodal model pass",
              "Text and image representations meet learned parameters, attention, and task instructions.",
              modelChips
            ),
            coreStage(
              3,
              "decision",
              "Model output",
              "Propose the next useful step",
              "The model emits tokens. It can draft an answer or describe a tool call, but it cannot grant itself authority."
            ),
          ]
        ),
        element("section", { className: ["ai-request-flow__fork"] }, [
          element("span", { className: ["ai-request-flow__fork-icon"] }, [
            icon("decision", "ai-request-flow__icon"),
          ]),
          element("div", {}, [
            element("p", { className: ["ai-request-flow__fork-label"] }, [
              text("Model decision point"),
            ]),
            element("h4", { className: ["ai-request-flow__fork-title"] }, [
              text("Answer now, or request more evidence?"),
            ]),
          ]),
          element("ul", { className: ["ai-request-flow__fork-options"] }, [
            element("li", { "data-route": "answer" }, [text("Draft answer")]),
            element("li", { "data-route": "tool" }, [text("Request tool")]),
          ]),
        ]),
        element("div", { className: ["ai-request-flow__routes"] }, [
          routeSection(
            "answer",
            "Path A",
            "Answer path",
            "Use when the supplied evidence appears sufficient. Every claim still faces review.",
            answerStages
          ),
          routeSection(
            "tool",
            "Path B",
            "Guarded tool path",
            "Use when more evidence is needed. Crossing into action requires host-controlled validation.",
            toolStages
          ),
        ]),
        element("div", { className: ["ai-request-flow__loop"] }, [
          element("span", { className: ["ai-request-flow__loop-icon"] }, [
            icon("return", "ai-request-flow__icon"),
          ]),
          element("p", {}, [
            element("strong", {}, [text("Evidence return loop")]),
            text(" The observation and its provenance join the context packet. The model runs another pass; its weights are not rewritten by this search."),
          ]),
        ]),
      ]),
      element(
        "figcaption",
        { id: captionId, className: ["ai-request-flow__caption"] },
        [
          element("strong", {}, [text("System takeaway")]),
          text(" "),
          text(flow.takeaway),
        ]
      ),
    ]
  );
}

/** Render the fixed modern-AI request flow as semantic server HTML. */
export function rehypeAiRequestFlows() {
  return (tree: HastRoot) => {
    let count = 0;
    visit(tree, "element", (node: Element, index, parent) => {
      if (!parent || typeof index !== "number") return;
      const fence = fenceSource(node);
      if (!fence?.classes.includes("language-ai-request-flow")) return;

      const block = aiRequestFlowFromSource(fence.source, count);
      if (!block) return;
      count += 1;
      parent.children[index] = block;
    });
  };
}
