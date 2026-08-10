import { visit } from "unist-util-visit";
import type { Element, ElementContent, Root as HastRoot } from "hast";
import {
  element,
  fenceSource,
  stringArrayValue,
  stringValue,
  text,
} from "./hast";

type TokenUnitKind = "characters" | "words" | "subwords";

type TokenUnitStrategy = {
  kind: TokenUnitKind;
  title: string;
  verdict: string;
  pieces: string[];
  vocabulary: string;
  newText: string;
  compute: string;
  takeaway: string;
  lossy: boolean;
};

type TokenUnitExample = {
  id: string;
  title: string;
  text: string;
  note: string;
  strategies: TokenUnitStrategy[];
};

const TOKEN_UNIT_KINDS: TokenUnitKind[] = [
  "characters",
  "words",
  "subwords",
];

function recordValue(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function booleanValue(value: unknown): boolean {
  return value === true;
}

function safeId(value: unknown): string | null {
  const id = stringValue(value);
  return id && /^[a-z0-9-]{1,48}$/.test(id) ? id : null;
}

function kindValue(value: unknown): TokenUnitKind | null {
  return TOKEN_UNIT_KINDS.includes(value as TokenUnitKind)
    ? (value as TokenUnitKind)
    : null;
}

function strategyValue(value: unknown): TokenUnitStrategy | null {
  const record = recordValue(value);
  if (!record) return null;

  const kind = kindValue(record.kind);
  const title = stringValue(record.title);
  const verdict = stringValue(record.verdict);
  const pieces = stringArrayValue(record.pieces).slice(0, 80);
  const vocabulary = stringValue(record.vocabulary);
  const newText = stringValue(record.newText);
  const compute = stringValue(record.compute);
  const takeaway = stringValue(record.takeaway);

  if (
    !kind ||
    !title ||
    !verdict ||
    pieces.length === 0 ||
    !vocabulary ||
    !newText ||
    !compute ||
    !takeaway
  ) {
    return null;
  }

  return {
    kind,
    title,
    verdict,
    pieces,
    vocabulary,
    newText,
    compute,
    takeaway,
    lossy: booleanValue(record.lossy),
  };
}

function exampleValue(value: unknown): TokenUnitExample | null {
  const record = recordValue(value);
  if (!record) return null;

  const id = safeId(record.id);
  const title = stringValue(record.title);
  const sourceText = stringValue(record.text);
  const note = stringValue(record.note);
  const strategies = Array.isArray(record.strategies)
    ? record.strategies
        .map(strategyValue)
        .filter((item): item is TokenUnitStrategy => Boolean(item))
    : [];
  const kinds = new Set(strategies.map((strategy) => strategy.kind));

  if (
    !id ||
    !title ||
    !sourceText ||
    !note ||
    strategies.length !== TOKEN_UNIT_KINDS.length ||
    kinds.size !== TOKEN_UNIT_KINDS.length
  ) {
    return null;
  }

  return { id, title, text: sourceText, note, strategies };
}

function detailCard(label: string, copy: string): Element {
  return element("div", { className: ["token-unit-lab__detail"] }, [
    element("p", { className: ["token-unit-lab__detail-label"] }, [text(label)]),
    element("p", { className: ["token-unit-lab__detail-copy"] }, [text(copy)]),
  ]);
}

function pieceTile(piece: string, index: number): Element {
  const isSpace = piece === "SPACE";
  const isUnknown = piece === "[UNK]";
  return element(
    "li",
    {
      className: ["token-unit-lab__piece"],
      "data-space": isSpace ? "true" : "false",
      "data-unknown": isUnknown ? "true" : "false",
      style: `--piece-order: ${Math.min(index, 14)}`,
    },
    [
      element("code", {}, [text(piece)]),
      ...(isSpace
        ? [
            element(
              "span",
              { className: ["sr-only"] },
              [text("space character")]
            ),
          ]
        : []),
    ]
  );
}

function strategyPanel(
  example: TokenUnitExample,
  strategy: TokenUnitStrategy,
  blockId: string,
  selected: boolean
): Element {
  const panelId = `${blockId}-${example.id}-${strategy.kind}`;
  return element(
    "section",
    {
      id: panelId,
      className: ["token-unit-lab__panel"],
      "data-token-unit-panel": "true",
      "data-example-id": example.id,
      "data-strategy-kind": strategy.kind,
      "data-kind": strategy.kind,
      "data-lossy": strategy.lossy ? "true" : "false",
      hidden: selected ? undefined : true,
      "aria-labelledby": `${panelId}-title`,
    },
    [
      element("div", { className: ["token-unit-lab__panel-heading"] }, [
        element("div", {}, [
          element("p", { className: ["token-unit-lab__eyebrow"] }, [
            text(`${example.title} / ${strategy.title}`),
          ]),
          element(
            "h3",
            { id: `${panelId}-title`, className: ["token-unit-lab__verdict"] },
            [text(strategy.verdict)]
          ),
        ]),
        element("p", { className: ["token-unit-lab__count"] }, [
          element("strong", {}, [text(String(strategy.pieces.length))]),
          text(strategy.pieces.length === 1 ? " model position" : " model positions"),
        ]),
      ]),
      element("div", { className: ["token-unit-lab__source"] }, [
        element("span", {}, [text("Original text")]),
        element("code", {}, [text(example.text)]),
      ]),
      element(
        "ol",
        {
          className: ["token-unit-lab__pieces"],
          "aria-label": `${strategy.title} representation with ${strategy.pieces.length} positions`,
        },
        strategy.pieces.map(pieceTile)
      ),
      element("p", { className: ["token-unit-lab__example-note"] }, [
        text(example.note),
      ]),
      element("div", { className: ["token-unit-lab__details"] }, [
        detailCard("Vocabulary pressure", strategy.vocabulary),
        detailCard("Previously unseen text", strategy.newText),
        detailCard("Sequence cost", strategy.compute),
      ]),
      element("p", { className: ["token-unit-lab__takeaway"] }, [
        element("strong", {}, [text("Engineering reading: ")]),
        text(strategy.takeaway),
      ]),
    ]
  );
}

function tokenUnitLabFromSource(source: string, count: number): Element | null {
  let value: unknown;
  try {
    value = JSON.parse(source);
  } catch {
    return null;
  }

  const record = recordValue(value);
  if (!record) return null;

  const label = stringValue(record.label) ?? "Interactive comparison";
  const title = stringValue(record.title);
  const instruction = stringValue(record.instruction);
  const note = stringValue(record.note);
  const examples = Array.isArray(record.examples)
    ? record.examples
        .map(exampleValue)
        .filter((item): item is TokenUnitExample => Boolean(item))
        .slice(0, 4)
    : [];

  if (!title || !instruction || !note || examples.length < 2) return null;

  const blockId = `token-unit-lab-${count}`;
  const initialExample = examples[0];
  const initialKind: TokenUnitKind = "characters";
  const panels: ElementContent[] = [];

  examples.forEach((example) => {
    TOKEN_UNIT_KINDS.forEach((kind) => {
      const strategy = example.strategies.find((item) => item.kind === kind);
      if (!strategy) return;
      panels.push(
        strategyPanel(
          example,
          strategy,
          blockId,
          example.id === initialExample.id && kind === initialKind
        )
      );
    });
  });

  return element(
    "section",
    {
      className: ["token-unit-lab"],
      "data-token-unit-lab": "true",
      "data-active-example": initialExample.id,
      "data-active-strategy": initialKind,
      "aria-label": title,
    },
    [
      element("header", { className: ["token-unit-lab__header"] }, [
        element("p", { className: ["token-unit-lab__label"] }, [text(label)]),
        element("p", { className: ["token-unit-lab__title"] }, [text(title)]),
        element("p", { className: ["token-unit-lab__instruction"] }, [
          text(instruction),
        ]),
      ]),
      element("div", { className: ["token-unit-lab__controls"] }, [
        element("div", { className: ["token-unit-lab__control-group"] }, [
          element("p", { className: ["token-unit-lab__control-label"] }, [
            text("1. Choose text"),
          ]),
          element(
            "div",
            { className: ["token-unit-lab__example-choices"], role: "group" },
            examples.map((example, index) =>
              element(
                "button",
                {
                  type: "button",
                  className: ["token-unit-lab__example-choice"],
                  "data-token-unit-example": example.id,
                  "aria-pressed": index === 0 ? "true" : "false",
                },
                [
                  element("span", { "aria-hidden": "true" }, [
                    text(String(index + 1).padStart(2, "0")),
                  ]),
                  text(example.title),
                ]
              )
            )
          ),
        ]),
        element("div", { className: ["token-unit-lab__control-group"] }, [
          element("p", { className: ["token-unit-lab__control-label"] }, [
            text("2. Choose units"),
          ]),
          element(
            "div",
            { className: ["token-unit-lab__strategy-choices"], role: "group" },
            TOKEN_UNIT_KINDS.map((kind, index) =>
              element(
                "button",
                {
                  type: "button",
                  className: ["token-unit-lab__strategy-choice"],
                  "data-token-unit-strategy": kind,
                  "data-kind": kind,
                  "aria-pressed": index === 0 ? "true" : "false",
                },
                [text(kind === "subwords" ? "Subword tokens" : kind[0].toUpperCase() + kind.slice(1))]
              )
            )
          ),
        ]),
      ]),
      element("div", { className: ["token-unit-lab__panels"] }, panels),
      element("p", { className: ["token-unit-lab__note"] }, [text(note)]),
      element(
        "p",
        {
          className: ["token-unit-lab__status"],
          role: "status",
          "aria-live": "polite",
        },
        [
          text(
            `${initialExample.title}. Characters. ${initialExample.strategies.find((item) => item.kind === initialKind)?.pieces.length ?? 0} model positions.`
          ),
        ]
      ),
    ]
  );
}

/** Render a three-way token-unit comparison as semantic, printable HTML. */
export function rehypeTokenUnitLabs() {
  return (tree: HastRoot) => {
    let count = 0;
    visit(tree, "element", (node: Element, index, parent) => {
      if (!parent || typeof index !== "number") return;
      const fence = fenceSource(node);
      if (!fence?.classes.includes("language-token-unit-lab")) return;

      const block = tokenUnitLabFromSource(fence.source, count);
      if (!block) return;
      count += 1;
      parent.children[index] = block;
    });
  };
}
