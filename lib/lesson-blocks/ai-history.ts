import { visit } from "unist-util-visit";
import type { Element, Root as HastRoot } from "hast";
import {
  element,
  fenceSource,
  stringArrayValue,
  stringValue,
  text,
} from "./hast";

type AiHistoryKind =
  | "logic"
  | "rules"
  | "statistics"
  | "deep"
  | "attention"
  | "foundation"
  | "systems";

type AiHistoryEra = {
  kind: AiHistoryKind;
  years: string;
  name: string;
  question: string;
  behaviorSource: string;
  breakthrough: string;
  archive: string;
  limit: string;
  survives: string;
  ingredients: string[];
};

const AI_HISTORY_KINDS: AiHistoryKind[] = [
  "logic",
  "rules",
  "statistics",
  "deep",
  "attention",
  "foundation",
  "systems",
];

function aiHistoryKind(value: unknown): AiHistoryKind | null {
  return AI_HISTORY_KINDS.includes(value as AiHistoryKind)
    ? (value as AiHistoryKind)
    : null;
}

function normalizeEra(raw: unknown): AiHistoryEra | null {
  if (!raw || typeof raw !== "object") return null;

  const record = raw as Record<string, unknown>;
  const kind = aiHistoryKind(record.kind);
  const years = stringValue(record.years);
  const name = stringValue(record.name);
  const question = stringValue(record.question);
  const behaviorSource = stringValue(record.behaviorSource);
  const breakthrough = stringValue(record.breakthrough);
  const archive = stringValue(record.archive);
  const limit = stringValue(record.limit);
  const survives = stringValue(record.survives);
  const ingredients = stringArrayValue(record.ingredients).slice(0, 6);

  if (
    !kind ||
    !years ||
    !name ||
    !question ||
    !behaviorSource ||
    !breakthrough ||
    !archive ||
    !limit ||
    !survives ||
    ingredients.length < 2
  ) {
    return null;
  }

  return {
    kind,
    years,
    name,
    question,
    behaviorSource,
    breakthrough,
    archive,
    limit,
    survives,
    ingredients,
  };
}

function historyIcon(kind: AiHistoryKind, className: string): Element {
  const paths: Record<AiHistoryKind, string[]> = {
    logic: [
      "M5 6h4v4H5zM15 6h4v4h-4zM10 16h4v4h-4z",
      "M9 8h6M7 10v3h5v3M17 10v3h-5",
    ],
    rules: [
      "M5 5h6v5H5zM13 14h6v5h-6z",
      "M11 7.5h3a3 3 0 0 1 3 3V14M8 10v7h5",
    ],
    statistics: [
      "M5 19V9M10 19V5M15 19v-7M20 19V8",
      "M3 19h19",
    ],
    deep: [
      "M5 6h3v3H5zM10.5 4.5h3v3h-3zM16 6h3v3h-3z",
      "M5 16h3v3H5zM10.5 14.5h3v3h-3zM16 16h3v3h-3z",
      "M8 7.5h2.5M13.5 6h2.5M6.5 9v7M12 7.5v7M17.5 9v7",
    ],
    attention: [
      "M12 4v4M5.5 7.5l3 2M18.5 7.5l-3 2M4 15h4M20 15h-4M7 20l3-3M17 20l-3-3",
      "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z",
    ],
    foundation: [
      "M4 7.5 12 4l8 3.5-8 3.5-8-3.5Z",
      "M4 12l8 3.5 8-3.5M4 16.5 12 20l8-3.5",
    ],
    systems: [
      "M7 7a6 6 0 0 1 10-1M17 6h-3M17 6v3M17 17a6 6 0 0 1-10 1M7 18h3M7 18v-3",
      "M9 10h6v4H9z",
    ],
  };

  return element(
    "svg",
    {
      className: [className],
      viewBox: "0 0 24 24",
      fill: "none",
      "aria-hidden": "true",
    },
    paths[kind].map((d) =>
      element("path", {
        d,
        stroke: "currentColor",
        strokeWidth: 1.55,
        strokeLinecap: "round",
        strokeLinejoin: "round",
      })
    )
  );
}

function eraChoice(
  era: AiHistoryEra,
  index: number,
  blockId: string
): Element {
  return element(
    "button",
    {
      type: "button",
      className: ["ai-history-lab__choice"],
      "data-ai-history-choice": String(index),
      "data-kind": era.kind,
      "aria-pressed": String(index === 0),
      "aria-controls": `${blockId}-panel-${index}`,
    },
    [
      element("span", { className: ["ai-history-lab__choice-index"] }, [
        text(String(index + 1).padStart(2, "0")),
      ]),
      historyIcon(era.kind, "ai-history-lab__choice-icon"),
      element("span", { className: ["ai-history-lab__choice-copy"] }, [
        element("span", { className: ["ai-history-lab__choice-years"] }, [
          text(era.years),
        ]),
        element("span", { className: ["ai-history-lab__choice-name"] }, [
          text(era.name),
        ]),
      ]),
    ]
  );
}

function eraDetail(label: string, copy: string): Element {
  return element("div", { className: ["ai-history-lab__detail"] }, [
    element("p", { className: ["ai-history-lab__detail-label"] }, [
      text(label),
    ]),
    element("p", { className: ["ai-history-lab__detail-copy"] }, [
      text(copy),
    ]),
  ]);
}

function eraPanel(
  era: AiHistoryEra,
  index: number,
  total: number,
  blockId: string
): Element {
  return element(
    "section",
    {
      id: `${blockId}-panel-${index}`,
      className: ["ai-history-lab__panel"],
      "data-ai-history-panel": String(index),
      "data-kind": era.kind,
      "aria-labelledby": `${blockId}-panel-title-${index}`,
    },
    [
      element("div", { className: ["ai-history-lab__panel-heading"] }, [
        element("span", { className: ["ai-history-lab__panel-icon"] }, [
          historyIcon(era.kind, "ai-history-lab__panel-icon-svg"),
        ]),
        element("div", { className: ["ai-history-lab__panel-heading-copy"] }, [
          element("p", { className: ["ai-history-lab__panel-kicker"] }, [
            text(`Era ${index + 1} of ${total} · ${era.years}`),
          ]),
          element(
            "p",
            {
              id: `${blockId}-panel-title-${index}`,
              className: ["ai-history-lab__panel-title"],
            },
            [text(era.name)]
          ),
          element("p", { className: ["ai-history-lab__panel-question"] }, [
            text(era.question),
          ]),
        ]),
      ]),
      element("div", { className: ["ai-history-lab__ingredients"] }, [
        element("span", { className: ["ai-history-lab__ingredients-label"] }, [
          text("New ingredients"),
        ]),
        ...era.ingredients.map((ingredient) =>
          element("span", { className: ["ai-history-lab__ingredient"] }, [
            text(ingredient),
          ])
        ),
      ]),
      element("div", { className: ["ai-history-lab__details"] }, [
        eraDetail("Behavior came from", era.behaviorSource),
        eraDetail("What changed", era.breakthrough),
        eraDetail("Inside the Archive Box", era.archive),
        eraDetail("Where it broke", era.limit),
      ]),
      element("p", { className: ["ai-history-lab__survives"] }, [
        element("strong", {}, [text("Still inside today's AI:")]),
        text(` ${era.survives}`),
      ]),
    ]
  );
}

function aiHistoryLabFromSource(source: string, count: number): Element | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(source);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;

  const record = parsed as Record<string, unknown>;
  const eras = Array.isArray(record.eras)
    ? record.eras
        .map(normalizeEra)
        .filter((era): era is AiHistoryEra => Boolean(era))
        .slice(0, 8)
    : [];
  if (eras.length < 5) return null;
  if (new Set(eras.map((era) => era.kind)).size !== eras.length) return null;

  const label = stringValue(record.label) ?? "Interactive history lab";
  const title =
    stringValue(record.title) ?? "Seven shifts that assembled modern AI";
  const instruction =
    stringValue(record.instruction) ??
    "Choose an era. Compare where behavior came from, what became possible, and what still failed.";
  const note =
    stringValue(record.note) ??
    "The eras overlap. Research traditions rarely begin or end on a single date.";
  const blockId = `ai-history-lab-${count}`;

  return element(
    "section",
    {
      className: ["ai-history-lab"],
      "data-ai-history-lab": "true",
      "data-active-era": "0",
      "data-active-kind": eras[0].kind,
      "aria-label": title,
    },
    [
      element("header", { className: ["ai-history-lab__header"] }, [
        element("p", { className: ["ai-history-lab__label"] }, [text(label)]),
        element("p", { className: ["ai-history-lab__title"] }, [text(title)]),
        element("p", { className: ["ai-history-lab__instruction"] }, [
          text(instruction),
        ]),
      ]),
      element(
        "div",
        {
          className: ["ai-history-lab__choices"],
          role: "group",
          "aria-label": "Eras in the development of artificial intelligence",
        },
        eras.map((era, index) => eraChoice(era, index, blockId))
      ),
      element(
        "div",
        { className: ["ai-history-lab__panels"] },
        eras.map((era, index) =>
          eraPanel(era, index, eras.length, blockId)
        )
      ),
      element("p", { className: ["ai-history-lab__note"] }, [text(note)]),
      element(
        "p",
        {
          className: ["ai-history-lab__status"],
          role: "status",
          "aria-live": "polite",
        },
        [text(`Era 1 of ${eras.length}: ${eras[0].name}`)]
      ),
    ]
  );
}

/**
 * Convert an ai-history-lab fence into a semantic, server-rendered comparison.
 * Every era is present before hydration. A small client enhancer turns the
 * comparison into a switcher while print and no-JavaScript views retain it all.
 */
export function rehypeAiHistoryLabs() {
  return (tree: HastRoot) => {
    let count = 0;

    visit(tree, "element", (node: Element, index, parent) => {
      if (!parent || typeof index !== "number") return;

      const fence = fenceSource(node);
      if (!fence || !fence.classes.includes("language-ai-history-lab")) return;

      const block = aiHistoryLabFromSource(fence.source, count);
      if (!block) return;

      count += 1;
      parent.children[index] = block;
    });
  };
}
