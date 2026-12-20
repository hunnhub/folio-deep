import type { Element, Root as HastRoot } from "hast";
import { visit } from "unist-util-visit";
import { element, fenceSource, stringValue, text } from "./hast";

const SOURCE_KINDS = ["thread", "memory", "artifacts"] as const;
const STAGE_KINDS = [
  "goal",
  "query",
  "gate",
  "retrieve",
  "context",
  "model",
  "output",
  "write",
] as const;

type SourceKind = (typeof SOURCE_KINDS)[number];
type StageKind = (typeof STAGE_KINDS)[number];

type MemoryMapSource = {
  kind: SourceKind;
  title: string;
  description: string;
  readRoute: string;
  writeRoute: string;
};

type MemoryMapStage = {
  kind: StageKind;
  title: string;
  detail: string;
};

type MemoryMap = {
  label: string;
  title: string;
  instruction: string;
  sources: MemoryMapSource[];
  stages: MemoryMapStage[];
  returnNote: string;
  caption: string;
};

function recordValue(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function boundedText(value: unknown, maximum: number): string | null {
  const copy = stringValue(value);
  return copy && copy.length <= maximum ? copy : null;
}

function sourceKindValue(value: unknown): SourceKind | null {
  return SOURCE_KINDS.includes(value as SourceKind)
    ? (value as SourceKind)
    : null;
}

function stageKindValue(value: unknown): StageKind | null {
  return STAGE_KINDS.includes(value as StageKind)
    ? (value as StageKind)
    : null;
}

function sourceValue(value: unknown): MemoryMapSource | null {
  const record = recordValue(value);
  if (!record) return null;

  const kind = sourceKindValue(record.kind);
  const title = boundedText(record.title, 100);
  const description = boundedText(record.description, 240);
  const readRoute = boundedText(record.readRoute, 180);
  const writeRoute = boundedText(record.writeRoute, 180);

  if (!kind || !title || !description || !readRoute || !writeRoute) {
    return null;
  }

  return { kind, title, description, readRoute, writeRoute };
}

function stageValue(value: unknown): MemoryMapStage | null {
  const record = recordValue(value);
  if (!record) return null;

  const kind = stageKindValue(record.kind);
  const title = boundedText(record.title, 100);
  const detail = boundedText(record.detail, 240);

  return kind && title && detail ? { kind, title, detail } : null;
}

function sourceIcon(kind: SourceKind): Element {
  const shared = {
    className: ["agent-memory-map__source-icon"],
    viewBox: "0 0 24 24",
    width: 24,
    height: 24,
    fill: "none",
    stroke: "currentColor",
    "stroke-width": 1.6,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    focusable: "false",
    "aria-hidden": "true",
  };

  if (kind === "thread") {
    return element("svg", shared, [
      element("rect", { x: 8, y: 5, width: 11, height: 14, rx: 2 }),
      element("path", { d: "M5 9v11a2 2 0 0 0 2 2h9" }),
      element("path", { d: "M11 9h5M11 13h5M11 17h3" }),
    ]);
  }

  if (kind === "memory") {
    return element("svg", shared, [
      element("ellipse", { cx: 12, cy: 5.5, rx: 7, ry: 3 }),
      element("path", { d: "M5 5.5v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" }),
      element("path", { d: "M5 11.5v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" }),
    ]);
  }

  return element("svg", shared, [
    element("path", { d: "M6 3h8l4 4v14H6z" }),
    element("path", { d: "M14 3v5h4M9 12h6M9 16h6" }),
  ]);
}

function returnIcon(): Element {
  return element(
    "svg",
    {
      className: ["agent-memory-map__return-icon"],
      viewBox: "0 0 28 28",
      width: 28,
      height: 28,
      fill: "none",
      stroke: "currentColor",
      "stroke-width": 1.8,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      focusable: "false",
      "aria-hidden": "true",
    },
    [
      element("path", { d: "M24 21H11a7 7 0 0 1-7-7V7" }),
      element("path", { d: "m1 10 3-3 3 3" }),
    ]
  );
}

function sourceCard(source: MemoryMapSource): Element {
  return element(
    "li",
    {
      className: ["agent-memory-map__source"],
      "data-source-kind": source.kind,
    },
    [
      element("div", { className: ["agent-memory-map__source-heading"] }, [
        sourceIcon(source.kind),
        element("h5", { className: ["agent-memory-map__source-title"] }, [
          text(source.title),
        ]),
      ]),
      element("p", { className: ["agent-memory-map__source-description"] }, [
        text(source.description),
      ]),
      element("dl", { className: ["agent-memory-map__source-routes"] }, [
        element("div", { className: ["agent-memory-map__source-route"] }, [
          element("dt", {}, [text("Read")]),
          element("dd", {}, [text(source.readRoute)]),
        ]),
        element("div", { className: ["agent-memory-map__source-route"] }, [
          element("dt", {}, [text("Write")]),
          element("dd", {}, [text(source.writeRoute)]),
        ]),
      ]),
    ]
  );
}

function stageCard(stage: MemoryMapStage, index: number): Element {
  const flow = index < 6 ? "read" : index === 6 ? "output" : "write";

  return element(
    "li",
    {
      className: ["agent-memory-map__stage"],
      "data-stage-kind": stage.kind,
      "data-flow": flow,
      style: `--stage-index: ${index}`,
    },
    [
      element("div", { className: ["agent-memory-map__stage-heading"] }, [
        element(
          "span",
          {
            className: ["agent-memory-map__stage-number"],
            "aria-hidden": "true",
          },
          [text(String(index + 1).padStart(2, "0"))]
        ),
        element("span", { className: ["agent-memory-map__stage-kind"] }, [
          text(flow === "read" ? "Read path" : flow === "write" ? "Write path" : "Outcome"),
        ]),
      ]),
      element("h4", { className: ["agent-memory-map__stage-title"] }, [
        text(stage.title),
      ]),
      element("p", { className: ["agent-memory-map__stage-detail"] }, [
        text(stage.detail),
      ]),
    ]
  );
}

function memoryMapValue(value: unknown): MemoryMap | null {
  const record = recordValue(value);
  if (!record || !Array.isArray(record.sources) || !Array.isArray(record.stages)) {
    return null;
  }

  const label = boundedText(record.label, 80);
  const title = boundedText(record.title, 140);
  const instruction = boundedText(record.instruction, 420);
  const returnNote = boundedText(record.returnNote, 320);
  const caption = boundedText(record.caption, 420);
  const sources = record.sources.map(sourceValue);
  const stages = record.stages.map(stageValue);

  if (
    !label ||
    !title ||
    !instruction ||
    !returnNote ||
    !caption ||
    sources.length !== SOURCE_KINDS.length ||
    stages.length !== STAGE_KINDS.length ||
    sources.some((source) => !source) ||
    stages.some((stage) => !stage)
  ) {
    return null;
  }

  const parsedSources = sources as MemoryMapSource[];
  const parsedStages = stages as MemoryMapStage[];
  const sourcesMatch = SOURCE_KINDS.every(
    (kind, index) => parsedSources[index].kind === kind
  );
  const stagesMatch = STAGE_KINDS.every(
    (kind, index) => parsedStages[index].kind === kind
  );

  return sourcesMatch && stagesMatch
    ? {
        label,
        title,
        instruction,
        sources: parsedSources,
        stages: parsedStages,
        returnNote,
        caption,
      }
    : null;
}

function memoryMapFromSource(source: string, count: number): Element | null {
  let value: unknown;
  try {
    value = JSON.parse(source);
  } catch {
    return null;
  }

  const map = memoryMapValue(value);
  if (!map) return null;

  const blockId = `agent-memory-map-${count}`;
  const titleId = `${blockId}-title`;
  const sourcesId = `${blockId}-sources`;
  const routeId = `${blockId}-route`;
  const captionId = `${blockId}-caption`;

  return element(
    "figure",
    {
      className: ["agent-memory-map"],
      "aria-labelledby": titleId,
      "aria-describedby": captionId,
    },
    [
      element("header", { className: ["agent-memory-map__header"] }, [
        element("div", { className: ["agent-memory-map__header-copy"] }, [
          element("p", { className: ["agent-memory-map__label"] }, [
            text(map.label),
          ]),
          element("h3", { id: titleId, className: ["agent-memory-map__title"] }, [
            text(map.title),
          ]),
          element("p", { className: ["agent-memory-map__instruction"] }, [
            text(map.instruction),
          ]),
        ]),
        element(
          "ul",
          {
            className: ["agent-memory-map__legend"],
            "aria-label": "Path legend",
          },
          [
            element("li", { "data-flow": "read" }, [
              element("span", { "aria-hidden": "true" }),
              text("Read into this call"),
            ]),
            element("li", { "data-flow": "write" }, [
              element("span", { "aria-hidden": "true" }),
              text("Return after validation"),
            ]),
          ]
        ),
      ]),
      element("div", { className: ["agent-memory-map__canvas"] }, [
        element(
          "section",
          {
            className: ["agent-memory-map__shelf"],
            "aria-labelledby": sourcesId,
          },
          [
            element("div", { className: ["agent-memory-map__shelf-heading"] }, [
              element("p", { className: ["agent-memory-map__shelf-index"] }, [
                text("Persistent boundary"),
              ]),
              element("h4", { id: sourcesId }, [text("Durable application state")]),
              element("p", {}, [
                text("Stored outside the current model invocation"),
              ]),
            ]),
            element(
              "ul",
              { className: ["agent-memory-map__sources"] },
              map.sources.map(sourceCard)
            ),
          ]
        ),
        element(
          "section",
          {
            className: ["agent-memory-map__runtime"],
            "aria-labelledby": routeId,
          },
          [
            element("div", { className: ["agent-memory-map__runtime-heading"] }, [
              element("p", { className: ["agent-memory-map__runtime-index"] }, [
                text("One decision cycle"),
              ]),
              element("h4", { id: routeId }, [text("State enters, inference runs, policy decides what returns")]),
            ]),
            element(
              "ol",
              {
                className: ["agent-memory-map__route"],
                "aria-label": "Agent memory read and write path",
              },
              map.stages.map(stageCard)
            ),
            element("div", { className: ["agent-memory-map__return"] }, [
              returnIcon(),
              element("p", {}, [
                element("strong", {}, [text("Validated return")]),
                text(" "),
                text(map.returnNote),
              ]),
            ]),
          ]
        ),
      ]),
      element(
        "figcaption",
        { id: captionId, className: ["agent-memory-map__caption"] },
        [text(map.caption)]
      ),
    ]
  );
}

/** Render the fixed agent-memory architecture as semantic server HTML. */
export function rehypeAgentMemoryMaps() {
  return (tree: HastRoot) => {
    let count = 0;
    visit(tree, "element", (node: Element, index, parent) => {
      if (!parent || typeof index !== "number") return;
      const fence = fenceSource(node);
      if (!fence?.classes.includes("language-agent-memory-map")) return;

      const block = memoryMapFromSource(fence.source, count);
      if (!block) return;
      count += 1;
      parent.children[index] = block;
    });
  };
}
