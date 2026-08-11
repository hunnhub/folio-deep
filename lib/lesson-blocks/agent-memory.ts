import type { Element, ElementContent, Root as HastRoot } from "hast";
import { visit } from "unist-util-visit";
import { element, fenceSource, stringValue, text } from "./hast";

const MEMORY_STEP_KINDS = [
  "capture",
  "propose",
  "gate",
  "store",
  "query",
  "filter",
  "retrieve",
  "context",
  "use",
  "revise",
] as const;

type MemoryStepKind = (typeof MEMORY_STEP_KINDS)[number];

type MemoryStep = {
  kind: MemoryStepKind;
  title: string;
  owner: string;
  input: string;
  operation: string;
  output: string;
  memoryState: string;
  modelContext: string;
};

type MemoryScenario = {
  id: string;
  title: string;
  summary: string;
  outcome: string;
  steps: MemoryStep[];
};

const KIND_LABELS: Record<MemoryStepKind, string> = {
  capture: "Capture",
  propose: "Propose",
  gate: "Gate",
  store: "Store",
  query: "Query",
  filter: "Filter",
  retrieve: "Retrieve",
  context: "Context",
  use: "Use",
  revise: "Revise",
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

function safeId(value: unknown): string | null {
  const id = stringValue(value);
  return id && /^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/.test(id)
    ? id
    : null;
}

function stepKindValue(value: unknown): MemoryStepKind | null {
  return MEMORY_STEP_KINDS.includes(value as MemoryStepKind)
    ? (value as MemoryStepKind)
    : null;
}

function stepValue(value: unknown): MemoryStep | null {
  const record = recordValue(value);
  if (!record) return null;

  const kind = stepKindValue(record.kind);
  const title = boundedText(record.title, 120);
  const owner = boundedText(record.owner, 80);
  const input = boundedText(record.input, 420);
  const operation = boundedText(record.operation, 520);
  const output = boundedText(record.output, 420);
  const memoryState = boundedText(record.memoryState, 520);
  const modelContext = boundedText(record.modelContext, 520);

  if (
    !kind ||
    !title ||
    !owner ||
    !input ||
    !operation ||
    !output ||
    !memoryState ||
    !modelContext
  ) {
    return null;
  }

  return {
    kind,
    title,
    owner,
    input,
    operation,
    output,
    memoryState,
    modelContext,
  };
}

function scenarioValue(value: unknown): MemoryScenario | null {
  const record = recordValue(value);
  if (!record || !Array.isArray(record.steps)) return null;
  if (record.steps.length < 3 || record.steps.length > 6) return null;

  const id = safeId(record.id);
  const title = boundedText(record.title, 120);
  const summary = boundedText(record.summary, 420);
  const outcome = boundedText(record.outcome, 420);
  const steps = record.steps.map(stepValue);

  if (
    !id ||
    !title ||
    !summary ||
    !outcome ||
    steps.some((step) => !step)
  ) {
    return null;
  }

  return {
    id,
    title,
    summary,
    outcome,
    steps: steps as MemoryStep[],
  };
}

function seedlingMascot(): Element {
  return element(
    "svg",
    {
      className: ["agent-memory-lab__mascot"],
      viewBox: "0 0 48 48",
      width: 48,
      height: 48,
      focusable: "false",
      "aria-hidden": "true",
    },
    [
      element("circle", {
        className: ["agent-memory-lab__mascot-halo"],
        cx: 24,
        cy: 24,
        r: 22,
      }),
      element("path", {
        className: ["agent-memory-lab__mascot-pot"],
        d: "M14 27h20l-2.2 12.2A3.4 3.4 0 0 1 28.5 42h-9a3.4 3.4 0 0 1-3.3-2.8L14 27Z",
      }),
      element("path", {
        className: ["agent-memory-lab__mascot-stem"],
        d: "M24 28V14.5",
      }),
      element("path", {
        className: ["agent-memory-lab__mascot-leaf"],
        d: "M23.8 17.5c-6.6.2-10.2-3-10.8-8.6 6.1-.6 10.6 2.1 10.8 8.6Z",
      }),
      element("path", {
        className: ["agent-memory-lab__mascot-leaf"],
        d: "M24.2 20.5c6.6.2 10.2-3 10.8-8.6-6.1-.6-10.6 2.1-10.8 8.6Z",
      }),
      element("circle", {
        className: ["agent-memory-lab__mascot-eye"],
        cx: 20,
        cy: 33,
        r: 1.2,
      }),
      element("circle", {
        className: ["agent-memory-lab__mascot-eye"],
        cx: 28,
        cy: 33,
        r: 1.2,
      }),
      element("path", {
        className: ["agent-memory-lab__mascot-smile"],
        d: "M21 36.2c1.8 1.7 4.2 1.7 6 0",
      }),
    ]
  );
}

function flowStage(label: string, copy: string): Element {
  return element("li", { className: ["agent-memory-lab__flow-stage"] }, [
    element("span", { className: ["agent-memory-lab__flow-label"] }, [
      text(label),
    ]),
    element("p", { className: ["agent-memory-lab__flow-copy"] }, [text(copy)]),
  ]);
}

function stateCard(label: string, copy: string, className: string): Element {
  return element("div", { className: ["agent-memory-lab__state-card", className] }, [
    element("dt", {}, [text(label)]),
    element("dd", {}, [text(copy)]),
  ]);
}

function stepPanel(
  step: MemoryStep,
  scenario: MemoryScenario,
  blockId: string,
  stepIndex: number,
  selected: boolean
): Element {
  const panelId = `${blockId}-${scenario.id}-step-${stepIndex + 1}`;
  const titleId = `${panelId}-title`;

  return element(
    "article",
    {
      id: panelId,
      className: ["agent-memory-lab__step-panel"],
      "data-agent-memory-step-panel": String(stepIndex),
      "data-step-kind": step.kind,
      hidden: selected ? undefined : true,
      "aria-labelledby": titleId,
    },
    [
      element("div", { className: ["agent-memory-lab__step-heading"] }, [
        element("div", { className: ["agent-memory-lab__step-heading-copy"] }, [
          element(
            "p",
            {
              className: ["agent-memory-lab__kind"],
              "data-step-kind": step.kind,
            },
            [
              element("span", {
                className: ["agent-memory-lab__kind-icon"],
                "aria-hidden": "true",
              }),
              element("span", { className: ["agent-memory-lab__kind-label"] }, [
                text(KIND_LABELS[step.kind]),
              ]),
            ]
          ),
          element(
            "h5",
            { id: titleId, className: ["agent-memory-lab__step-title"] },
            [text(step.title)]
          ),
        ]),
        element("p", { className: ["agent-memory-lab__owner"] }, [
          element("span", {}, [text("Owner")]),
          text(step.owner),
        ]),
      ]),
      element(
        "ol",
        {
          className: ["agent-memory-lab__flow"],
          "aria-label": `Data flow for ${step.title}`,
        },
        [
          flowStage("Input", step.input),
          flowStage("Operation", step.operation),
          flowStage("Output", step.output),
        ]
      ),
      element("dl", { className: ["agent-memory-lab__states"] }, [
        stateCard(
          "Memory state after this step",
          step.memoryState,
          "agent-memory-lab__state-card--memory"
        ),
        stateCard(
          "What the model can see now",
          step.modelContext,
          "agent-memory-lab__state-card--context"
        ),
      ]),
    ]
  );
}

function scenarioPanel(
  scenario: MemoryScenario,
  blockId: string,
  scenarioIndex: number,
  selected: boolean
): Element {
  const scenarioId = `${blockId}-${scenario.id}`;
  const headingId = `${scenarioId}-title`;

  return element(
    "section",
    {
      id: scenarioId,
      className: ["agent-memory-lab__scenario"],
      "data-agent-memory-scenario-panel": scenario.id,
      "data-active-step": "0",
      hidden: selected ? undefined : true,
      "aria-labelledby": headingId,
    },
    [
      element("div", { className: ["agent-memory-lab__scenario-heading"] }, [
        element("div", {}, [
          element("p", { className: ["agent-memory-lab__scenario-index"] }, [
            text(`Scenario ${String(scenarioIndex + 1).padStart(2, "0")}`),
          ]),
          element(
            "h4",
            { id: headingId, className: ["agent-memory-lab__scenario-title"] },
            [text(scenario.title)]
          ),
          element("p", { className: ["agent-memory-lab__scenario-summary"] }, [
            text(scenario.summary),
          ]),
        ]),
        element("p", { className: ["agent-memory-lab__outcome"] }, [
          element("strong", {}, [text("Outcome")]),
          text(scenario.outcome),
        ]),
      ]),
      element(
        "nav",
        {
          className: ["agent-memory-lab__step-rail"],
          "aria-label": `Steps in ${scenario.title}`,
        },
        [
          element(
            "ol",
            { className: ["agent-memory-lab__step-list"] },
            scenario.steps.map((step, stepIndex) =>
              element("li", { className: ["agent-memory-lab__step-item"] }, [
                element(
                  "button",
                  {
                    type: "button",
                    className: ["agent-memory-lab__step-button"],
                    "data-agent-memory-step": String(stepIndex),
                    "data-step-kind": step.kind,
                    "aria-controls": `${blockId}-${scenario.id}-step-${stepIndex + 1}`,
                    "aria-current": stepIndex === 0 ? "step" : undefined,
                  },
                  [
                    element("span", { className: ["agent-memory-lab__step-number"] }, [
                      text(String(stepIndex + 1).padStart(2, "0")),
                    ]),
                    element("span", { className: ["agent-memory-lab__step-button-copy"] }, [
                      element("span", { className: ["agent-memory-lab__step-button-kind"] }, [
                        element("span", {
                          className: ["agent-memory-lab__kind-icon"],
                          "aria-hidden": "true",
                        }),
                        text(KIND_LABELS[step.kind]),
                      ]),
                      element("span", { className: ["agent-memory-lab__step-button-title"] }, [
                        text(step.title),
                      ]),
                    ]),
                  ]
                ),
              ])
            )
          ),
        ]
      ),
      element(
        "div",
        { className: ["agent-memory-lab__step-panels"] },
        scenario.steps.map((step, stepIndex) =>
          stepPanel(step, scenario, blockId, stepIndex, stepIndex === 0)
        )
      ),
    ]
  );
}

function agentMemoryLabFromSource(source: string, count: number): Element | null {
  let value: unknown;
  try {
    value = JSON.parse(source);
  } catch {
    return null;
  }

  const record = recordValue(value);
  if (!record || !Array.isArray(record.scenarios)) return null;
  if (record.scenarios.length < 2 || record.scenarios.length > 4) return null;

  const label = boundedText(record.label, 80);
  const title = boundedText(record.title, 140);
  const instruction = boundedText(record.instruction, 420);
  const note = boundedText(record.note, 420);
  const agentName = boundedText(record.agentName, 80);
  const agentRole = boundedText(record.agentRole, 120);
  const scenarios = record.scenarios.map(scenarioValue);

  if (
    !label ||
    !title ||
    !instruction ||
    !note ||
    !agentName ||
    !agentRole ||
    scenarios.some((scenario) => !scenario)
  ) {
    return null;
  }

  const parsedScenarios = scenarios as MemoryScenario[];
  if (new Set(parsedScenarios.map((scenario) => scenario.id)).size !== parsedScenarios.length) {
    return null;
  }

  const blockId = `agent-memory-lab-${count}`;
  const initialScenario = parsedScenarios[0];
  const initialStep = initialScenario.steps[0];
  const titleId = `${blockId}-title`;
  const scenarioLabelId = `${blockId}-scenario-label`;
  const scenarioPanels: ElementContent[] = parsedScenarios.map(
    (scenario, scenarioIndex) =>
      scenarioPanel(scenario, blockId, scenarioIndex, scenarioIndex === 0)
  );

  return element(
    "section",
    {
      className: ["agent-memory-lab"],
      "data-agent-memory-lab": "true",
      "data-active-scenario": initialScenario.id,
      "aria-labelledby": titleId,
    },
    [
      element("header", { className: ["agent-memory-lab__header"] }, [
        element("div", { className: ["agent-memory-lab__header-copy"] }, [
          element("p", { className: ["agent-memory-lab__label"] }, [text(label)]),
          element("h3", { id: titleId, className: ["agent-memory-lab__title"] }, [
            text(title),
          ]),
          element("p", { className: ["agent-memory-lab__instruction"] }, [
            text(instruction),
          ]),
        ]),
        element(
          "div",
          {
            className: ["agent-memory-lab__agent"],
            "aria-label": `${agentName}, ${agentRole}`,
          },
          [
            seedlingMascot(),
            element("p", { className: ["agent-memory-lab__agent-copy"] }, [
              element("strong", {}, [text(agentName)]),
              element("span", {}, [text(agentRole)]),
            ]),
          ]
        ),
      ]),
      element("div", { className: ["agent-memory-lab__scenario-controls"] }, [
        element(
          "p",
          { id: scenarioLabelId, className: ["agent-memory-lab__control-label"] },
          [text("Choose a memory journey")]
        ),
        element(
          "div",
          {
            className: ["agent-memory-lab__scenario-buttons"],
            role: "group",
            "aria-labelledby": scenarioLabelId,
          },
          parsedScenarios.map((scenario, scenarioIndex) =>
            element(
              "button",
              {
                type: "button",
                className: ["agent-memory-lab__scenario-button"],
                "data-agent-memory-scenario": scenario.id,
                "aria-controls": `${blockId}-${scenario.id}`,
                "aria-pressed": scenarioIndex === 0 ? "true" : "false",
              },
              [
                element("span", { "aria-hidden": "true" }, [
                  text(String(scenarioIndex + 1).padStart(2, "0")),
                ]),
                text(scenario.title),
              ]
            )
          )
        ),
      ]),
      element(
        "div",
        { className: ["agent-memory-lab__scenarios"] },
        scenarioPanels
      ),
      element("p", { className: ["agent-memory-lab__note"] }, [text(note)]),
      element(
        "p",
        {
          className: ["agent-memory-lab__status"],
          role: "status",
          "aria-live": "polite",
          "aria-atomic": "true",
        },
        [
          text(
            `${initialScenario.title}. Step 1 of ${initialScenario.steps.length}: ${initialStep.title}. ${KIND_LABELS[initialStep.kind]}.`
          ),
        ]
      ),
    ]
  );
}

/** Render agent-memory journeys as semantic HTML with optional enhancement. */
export function rehypeAgentMemoryLabs() {
  return (tree: HastRoot) => {
    let count = 0;
    visit(tree, "element", (node: Element, index, parent) => {
      if (!parent || typeof index !== "number") return;
      const fence = fenceSource(node);
      if (!fence?.classes.includes("language-agent-memory-lab")) return;

      const block = agentMemoryLabFromSource(fence.source, count);
      if (!block) return;
      count += 1;
      parent.children[index] = block;
    });
  };
}
