import { visit } from "unist-util-visit";
import type { Element, ElementContent, Root as HastRoot } from "hast";
import {
  boundedInteger,
  element,
  stringValue,
  text,
} from "./hast";

type AiSystemKind =
  | "input"
  | "context"
  | "model"
  | "runtime"
  | "operations";

type AiSystemStage = {
  kind: AiSystemKind;
  title: string;
  owner: string;
  job: string;
  doesNot: string;
  anchor: string;
  failure: string;
};

type TokenCandidate = {
  token: string;
  weight: number;
  reason: string;
};

type TokenScenario = {
  id: string;
  title: string;
  context: string;
  candidates: TokenCandidate[];
};

const AI_SYSTEM_KINDS: AiSystemKind[] = [
  "input",
  "context",
  "model",
  "runtime",
  "operations",
];

function aiSystemKind(value: unknown): AiSystemKind | null {
  return AI_SYSTEM_KINDS.includes(value as AiSystemKind)
    ? (value as AiSystemKind)
    : null;
}

function normalizeAiSystemStage(raw: unknown): AiSystemStage | null {
  if (!raw || typeof raw !== "object") return null;

  const record = raw as Record<string, unknown>;
  const kind = aiSystemKind(record.kind);
  const title = stringValue(record.title);
  const owner = stringValue(record.owner);
  const job = stringValue(record.job);
  const doesNot = stringValue(record.doesNot);
  const anchor = stringValue(record.anchor);
  const failure = stringValue(record.failure);

  if (!kind || !title || !owner || !job || !doesNot || !anchor || !failure) {
    return null;
  }

  return { kind, title, owner, job, doesNot, anchor, failure };
}

function systemConnector(index: number): Element {
  return element(
    "span",
    {
      className: ["ai-system-map__connector"],
      "data-ai-system-connector": String(index),
      "aria-hidden": "true",
    },
    [element("span", { className: ["ai-system-map__connector-line"] })]
  );
}

function systemStageChoice(
  stage: AiSystemStage,
  index: number,
  blockId: string
): Element {
  return element(
    "button",
    {
      type: "button",
      className: ["ai-system-map__stage"],
      "data-ai-system-stage": String(index),
      "data-kind": stage.kind,
      "aria-pressed": String(index === 0),
      "aria-controls": `${blockId}-panel-${index}`,
    },
    [
      element(
        "span",
        { className: ["ai-system-map__stage-number"], "aria-hidden": "true" },
        [text(String(index + 1).padStart(2, "0"))]
      ),
      element("span", { className: ["ai-system-map__stage-title"] }, [
        text(stage.title),
      ]),
      element("span", { className: ["ai-system-map__stage-owner"] }, [
        text(stage.owner),
      ]),
    ]
  );
}

function systemRouteChildren(
  stages: AiSystemStage[],
  blockId: string
): ElementContent[] {
  const children: ElementContent[] = [];

  stages.forEach((stage, index) => {
    children.push(systemStageChoice(stage, index, blockId));
    if (index < stages.length - 1) children.push(systemConnector(index));
  });

  return children;
}

function systemDetail(label: string, copy: string): Element {
  return element("div", { className: ["ai-system-map__detail"] }, [
    element("p", { className: ["ai-system-map__detail-label"] }, [text(label)]),
    element("p", { className: ["ai-system-map__detail-copy"] }, [text(copy)]),
  ]);
}

function systemPanel(
  stage: AiSystemStage,
  index: number,
  blockId: string
): Element {
  return element(
    "section",
    {
      id: `${blockId}-panel-${index}`,
      className: ["ai-system-map__panel"],
      "data-ai-system-panel": String(index),
      "data-kind": stage.kind,
      hidden: index !== 0,
    },
    [
      element("div", { className: ["ai-system-map__panel-heading"] }, [
        element("p", { className: ["ai-system-map__panel-kicker"] }, [
          text(`Stage ${index + 1} of 5`),
        ]),
        element("p", { className: ["ai-system-map__panel-title"] }, [
          text(stage.title),
        ]),
      ]),
      element("div", { className: ["ai-system-map__details"] }, [
        systemDetail("Owner", stage.owner),
        systemDetail("Job", stage.job),
        systemDetail("In the repair assistant", stage.anchor),
        systemDetail("Failure signal", stage.failure),
      ]),
      element("p", { className: ["ai-system-map__boundary"] }, [
        element("strong", {}, [text("Boundary:")]),
        text(` ${stage.doesNot}`),
      ]),
    ]
  );
}

function aiSystemMapFromSource(source: string, count: number): Element | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(source);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;

  const record = parsed as Record<string, unknown>;
  const stages = Array.isArray(record.stages)
    ? record.stages
        .map(normalizeAiSystemStage)
        .filter((stage): stage is AiSystemStage => Boolean(stage))
    : [];
  if (
    stages.length !== AI_SYSTEM_KINDS.length ||
    !AI_SYSTEM_KINDS.every((kind) =>
      stages.some((stage) => stage.kind === kind)
    )
  ) {
    return null;
  }

  const label = stringValue(record.label) ?? "Interactive system trace";
  const title =
    stringValue(record.title) ?? "A model call inside an engineered product";
  const instruction =
    stringValue(record.instruction) ??
    "Select a stage to inspect its owner, job, and failure boundary.";
  const blockId = `ai-system-map-${count}`;

  return element(
    "section",
    {
      className: ["ai-system-map", "ai-intro-lab"],
      "data-ai-system-map": "true",
      "data-active-stage": "0",
      "data-active-kind": stages[0].kind,
      "aria-label": title,
    },
    [
      element("header", { className: ["ai-intro-lab__header"] }, [
        element("p", { className: ["ai-intro-lab__label"] }, [text(label)]),
        element("p", { className: ["ai-intro-lab__title"] }, [text(title)]),
        element("p", { className: ["ai-intro-lab__instruction"] }, [
          text(instruction),
        ]),
      ]),
      element(
        "div",
        {
          className: ["ai-system-map__route"],
          role: "group",
          "aria-label": "Stages in the AI product request path",
        },
        systemRouteChildren(stages, blockId)
      ),
      element(
        "div",
        { className: ["ai-system-map__panels"], "aria-live": "polite" },
        stages.map((stage, index) =>
          systemPanel(stage, index, blockId)
        )
      ),
      element(
        "p",
        {
          className: ["ai-intro-lab__status"],
          role: "status",
          "aria-live": "polite",
        },
        [text(`Stage 1 of ${stages.length}: ${stages[0].title}`)]
      ),
    ]
  );
}

function normalizeTokenCandidate(raw: unknown): TokenCandidate | null {
  if (!raw || typeof raw !== "object") return null;

  const record = raw as Record<string, unknown>;
  const token = stringValue(record.token);
  const weight = boundedInteger(record.weight, 1, 5);
  const reason = stringValue(record.reason);
  if (!token || !weight || !reason) return null;

  return { token, weight, reason };
}

function normalizeTokenScenario(raw: unknown): TokenScenario | null {
  if (!raw || typeof raw !== "object") return null;

  const record = raw as Record<string, unknown>;
  const id = stringValue(record.id);
  const title = stringValue(record.title);
  const context = stringValue(record.context);
  const candidates = Array.isArray(record.candidates)
    ? record.candidates
        .map(normalizeTokenCandidate)
        .filter((candidate): candidate is TokenCandidate => Boolean(candidate))
        .slice(0, 5)
    : [];
  if (!id || !title || !context || candidates.length < 3) return null;

  return { id, title, context, candidates };
}

function tokenCandidateRow(
  candidate: TokenCandidate,
  highestWeight: number
): Element {
  const leading = candidate.weight === highestWeight;

  return element(
    "li",
    {
      className: [
        "next-token-lab__candidate",
        ...(leading ? ["next-token-lab__candidate--leading"] : []),
      ],
      "data-leading-candidate": String(leading),
    },
    [
      element("div", { className: ["next-token-lab__candidate-heading"] }, [
        element("code", { className: ["next-token-lab__token"] }, [
          text(candidate.token),
        ]),
        element("span", { className: ["next-token-lab__fit-label"] }, [
          text(leading ? "strongest relative fit" : "possible continuation"),
        ]),
      ]),
      element(
        "div",
        {
          className: ["next-token-lab__meter"],
          role: "img",
          "aria-label": `${candidate.token}: illustrative relative fit ${candidate.weight} out of 5`,
        },
        [
          element("span", {
            className: ["next-token-lab__meter-fill"],
            style: `--token-weight: ${candidate.weight / 5}`,
            "aria-hidden": "true",
          }),
        ]
      ),
      element("p", { className: ["next-token-lab__reason"] }, [
        text(candidate.reason),
      ]),
    ]
  );
}

function tokenScenarioPanel(
  scenario: TokenScenario,
  index: number,
  blockId: string
): Element {
  const highestWeight = Math.max(
    ...scenario.candidates.map((candidate) => candidate.weight)
  );
  const leading = scenario.candidates.find(
    (candidate) => candidate.weight === highestWeight
  );

  return element(
    "section",
    {
      id: `${blockId}-panel-${scenario.id}`,
      className: ["next-token-lab__panel"],
      "data-next-token-panel": String(index),
      hidden: index !== 0,
    },
    [
      element("p", { className: ["next-token-lab__panel-title"] }, [
        text(scenario.title),
      ]),
      element("p", { className: ["next-token-lab__panel-label"] }, [
        text("Current token context"),
      ]),
      element("p", { className: ["next-token-lab__context"] }, [
        text(scenario.context),
        element("span", { className: ["next-token-lab__cursor"], "aria-hidden": "true" }, [
          text(" "),
        ]),
      ]),
      element(
        "ol",
        {
          className: ["next-token-lab__candidates"],
          "aria-label": "Illustrative next-token candidates",
        },
        scenario.candidates.map((candidate) =>
          tokenCandidateRow(candidate, highestWeight)
        )
      ),
      element("p", { className: ["next-token-lab__result"] }, [
        element("strong", {}, [text("What changed:")]),
        text(
          ` The surrounding context made ${leading?.token ?? "one candidate"} the strongest relative fit in this teaching example.`
        ),
      ]),
    ]
  );
}

function nextTokenLabFromSource(source: string, count: number): Element | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(source);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;

  const record = parsed as Record<string, unknown>;
  const scenarios = Array.isArray(record.scenarios)
    ? record.scenarios
        .map(normalizeTokenScenario)
        .filter((scenario): scenario is TokenScenario => Boolean(scenario))
        .slice(0, 4)
    : [];
  if (scenarios.length < 2) return null;
  if (new Set(scenarios.map((scenario) => scenario.id)).size !== scenarios.length) {
    return null;
  }

  const label = stringValue(record.label) ?? "Next-token playground";
  const title =
    stringValue(record.title) ?? "Context changes the probability landscape";
  const instruction =
    stringValue(record.instruction) ??
    "Switch the context and watch which continuation becomes the strongest fit.";
  const note =
    stringValue(record.note) ??
    "The bars are invented for instruction. They are not probabilities from a live model.";
  const blockId = `next-token-lab-${count}`;

  return element(
    "section",
    {
      className: ["next-token-lab", "ai-intro-lab"],
      "data-next-token-lab": "true",
      "data-active-scenario": "0",
      "aria-label": title,
    },
    [
      element("header", { className: ["ai-intro-lab__header"] }, [
        element("p", { className: ["ai-intro-lab__label"] }, [text(label)]),
        element("p", { className: ["ai-intro-lab__title"] }, [text(title)]),
        element("p", { className: ["ai-intro-lab__instruction"] }, [
          text(instruction),
        ]),
      ]),
      element(
        "div",
        {
          className: ["next-token-lab__choices"],
          role: "group",
          "aria-label": "Context variations",
        },
        scenarios.map((scenario, index) =>
          element(
            "button",
            {
              type: "button",
              className: ["next-token-lab__choice"],
              "data-next-token-choice": String(index),
              "aria-pressed": String(index === 0),
              "aria-controls": `${blockId}-panel-${scenario.id}`,
            },
            [
              element(
                "span",
                { className: ["next-token-lab__choice-number"], "aria-hidden": "true" },
                [text(String(index + 1).padStart(2, "0"))]
              ),
              element("span", { className: ["next-token-lab__choice-title"] }, [
                text(scenario.title),
              ]),
            ]
          )
        )
      ),
      element(
        "div",
        { className: ["next-token-lab__panels"], "aria-live": "polite" },
        scenarios.map((scenario, index) =>
          tokenScenarioPanel(scenario, index, blockId)
        )
      ),
      element("p", { className: ["next-token-lab__note"] }, [text(note)]),
      element(
        "p",
        {
          className: ["ai-intro-lab__status"],
          role: "status",
          "aria-live": "polite",
        },
        [text(`Context 1 of ${scenarios.length}: ${scenarios[0].title}`)]
      ),
    ]
  );
}

function fenceSource(node: Element): { classes: string[]; source: string } | null {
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

/**
 * Render the introductory AI Engineering labs as semantic HTML. Browser code
 * only switches the already-rendered stages and scenarios after hydration.
 */
export function rehypeAiEngineeringIntroLabs() {
  return (tree: HastRoot) => {
    let systemMapCount = 0;
    let tokenLabCount = 0;

    visit(tree, "element", (node: Element, index, parent) => {
      if (!parent || typeof index !== "number") return;

      const fence = fenceSource(node);
      if (!fence) return;

      const isSystemMap = fence.classes.includes("language-ai-system-map");
      const isTokenLab = fence.classes.includes("language-next-token-lab");
      if (!isSystemMap && !isTokenLab) return;

      const block = isSystemMap
        ? aiSystemMapFromSource(fence.source, systemMapCount)
        : nextTokenLabFromSource(fence.source, tokenLabCount);
      if (!block) return;

      if (isSystemMap) systemMapCount += 1;
      else tokenLabCount += 1;
      parent.children[index] = block;
    });
  };
}
