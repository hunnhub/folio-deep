import { visit } from "unist-util-visit";
import type { Element, ElementContent, Root as HastRoot } from "hast";
import { element, fenceSource, stringValue, text } from "./hast";

/**
 * Teaching blocks for the Tokenizers section.
 *
 * Three fences are handled here, and all three follow the rule the other lesson
 * blocks follow: the server renders every panel as real HTML, so a lesson reads
 * correctly with no JavaScript and prints in full. The client enhancer in
 * `components/tokenizer-anatomy-labs.tsx` only decides which panel is visible.
 *
 * - tokenizer-pipeline   one string walked through the five tokenizer stages
 * - normalization-lab    what a normalizer keeps, unifies, or destroys
 * - token-boundary-lab   how a leading space or a capital changes the split
 */

/* ------------------------------------------------------------------ shared */

function recordValue(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function boundedText(value: unknown, maximum: number): string | null {
  const copy = stringValue(value);
  return copy && copy.length <= maximum ? copy : null;
}

/** An id safe to drop into a DOM attribute and a CSS.escape selector. */
function safeId(value: unknown): string | null {
  const id = stringValue(value);
  return id && /^[a-z0-9-]{1,48}$/.test(id) ? id : null;
}

/** Whitespace carries meaning in this lesson, so only the length is bounded. */
function rawText(value: unknown, maximum: number): string | null {
  if (typeof value !== "string" || value.length === 0) return null;
  return value.length <= maximum ? value : null;
}

function optionalText(value: unknown, maximum: number): string | undefined {
  return boundedText(value, maximum) ?? undefined;
}

function parseJson(source: string): Record<string, unknown> | null {
  try {
    return recordValue(JSON.parse(source));
  } catch {
    return null;
  }
}

function line(className: string, copy: string): Element {
  return element("p", { className: [className] }, [text(copy)]);
}

function statusLine(copy: string): Element {
  return element(
    "p",
    { className: ["tok-lab__status"], role: "status", "aria-live": "polite" },
    [text(copy)]
  );
}

function labHeader(label: string, title: string, instruction: string): Element {
  return element("header", { className: ["tok-lab__header"] }, [
    line("tok-lab__label", label),
    line("tok-lab__title", title),
    line("tok-lab__instruction", instruction),
  ]);
}

/** A short right-pointing chevron placed between an input and an output panel. */
function flowArrow(): Element {
  return element(
    "svg",
    {
      className: ["tok-flow-arrow"],
      viewBox: "0 0 24 24",
      fill: "none",
      "aria-hidden": "true",
    },
    [
      element(
        "path",
        {
          d: "M4 12h15m0 0-5.5-5.5M19 12l-5.5 5.5",
          stroke: "currentColor",
          strokeWidth: 1.6,
          strokeLinecap: "round",
          strokeLinejoin: "round",
        },
        []
      ),
    ]
  );
}

/* -------------------------------------------------- 1. tokenizer pipeline */

type PipelineStageKind =
  | "normalize"
  | "pretokenize"
  | "segment"
  | "postprocess"
  | "decode";

/** The five stages always appear in this order; data may not reorder them. */
const PIPELINE_STAGE_KINDS: PipelineStageKind[] = [
  "normalize",
  "pretokenize",
  "segment",
  "postprocess",
  "decode",
];

/**
 * Stages are grouped by what they do to the data, and colour follows the group
 * rather than the individual stage. Two stages hold a plain string, two cut a
 * string into pieces, one wraps the pieces up for the model.
 */
const PIPELINE_STAGE_FAMILY: Record<
  PipelineStageKind,
  "string" | "split" | "frame"
> = {
  normalize: "string",
  pretokenize: "split",
  segment: "split",
  postprocess: "frame",
  decode: "string",
};

type PipelinePieceKind = "chunk" | "token" | "special";

type PipelinePiece = {
  label: string;
  kind: PipelinePieceKind;
  id?: string;
  /** Flags a piece whose first character is a space it absorbed. */
  leading?: boolean;
};

type PipelineView =
  | { mode: "text"; value: string; codes?: string }
  | { mode: "pieces"; pieces: PipelinePiece[] };

type PipelineStage = {
  kind: PipelineStageKind;
  title: string;
  job: string;
  detail: string;
  changed: string;
  output: PipelineView;
};

type PipelineSample = {
  id: string;
  title: string;
  input: string;
  /** The input with invisible characters drawn in, when they matter. */
  display?: string;
  /** Code points worth spelling out before the first stage runs. */
  codes?: string;
  summary: string;
  stages: PipelineStage[];
};

function pieceValue(value: unknown): PipelinePiece | null {
  const record = recordValue(value);
  if (!record) return null;

  const label = rawText(record.label, 64);
  if (!label) return null;

  const kind =
    record.kind === "token" || record.kind === "special"
      ? record.kind
      : "chunk";

  return {
    label,
    kind,
    id: optionalText(record.id, 12),
    leading: record.leading === true,
  };
}

function viewValue(value: unknown): PipelineView | null {
  const record = recordValue(value);
  if (!record) return null;

  if (record.mode === "text") {
    const copy = rawText(record.value, 400);
    return copy
      ? { mode: "text", value: copy, codes: optionalText(record.codes, 220) }
      : null;
  }

  if (record.mode !== "pieces" || !Array.isArray(record.pieces)) return null;

  const pieces = record.pieces
    .map(pieceValue)
    .filter((piece): piece is PipelinePiece => Boolean(piece))
    .slice(0, 48);

  return pieces.length > 0 ? { mode: "pieces", pieces } : null;
}

function stageValue(
  value: unknown,
  expected: PipelineStageKind
): PipelineStage | null {
  const record = recordValue(value);
  if (!record || record.kind !== expected) return null;

  const title = boundedText(record.title, 60);
  const job = boundedText(record.job, 180);
  const detail = boundedText(record.detail, 700);
  const changed = boundedText(record.changed, 340);
  const output = viewValue(record.output);

  if (!title || !job || !detail || !changed || !output) return null;
  return { kind: expected, title, job, detail, changed, output };
}

function sampleValue(value: unknown): PipelineSample | null {
  const record = recordValue(value);
  if (!record) return null;

  const id = safeId(record.id);
  const title = boundedText(record.title, 48);
  const input = rawText(record.input, 200);
  const summary = boundedText(record.summary, 340);

  if (!id || !title || !input || !summary) return null;

  const raw: unknown[] = Array.isArray(record.stages) ? record.stages : [];
  if (raw.length !== PIPELINE_STAGE_KINDS.length) return null;

  const stages = PIPELINE_STAGE_KINDS.map((kind, index) =>
    stageValue(raw[index], kind)
  );
  if (stages.some((stage) => !stage)) return null;

  return {
    id,
    title,
    input,
    // Leading whitespace is often the point, so this must not be trimmed.
    display: rawText(record.display, 220) ?? undefined,
    codes: optionalText(record.codes, 220),
    summary,
    stages: stages as PipelineStage[],
  };
}

function pieceTile(piece: PipelinePiece, index: number): Element {
  return element(
    "li",
    {
      className: ["tok-piece"],
      "data-piece-kind": piece.kind,
      "data-leading": piece.leading ? "true" : "false",
      style: `--piece-order: ${Math.min(index, 18)}`,
    },
    [
      element("code", { className: ["tok-piece__label"] }, [text(piece.label)]),
      ...(piece.id
        ? [element("span", { className: ["tok-piece__id"] }, [text(piece.id)])]
        : []),
    ]
  );
}

function viewBody(view: PipelineView, label: string): Element {
  if (view.mode === "text") {
    return element("div", { className: ["tok-view", "tok-view--text"] }, [
      element("code", { className: ["tok-view__string"] }, [text(view.value)]),
      ...(view.codes
        ? [line("tok-view__codes", view.codes)]
        : []),
    ]);
  }

  return element("div", { className: ["tok-view", "tok-view--pieces"] }, [
    element(
      "ol",
      {
        className: ["tok-view__pieces"],
        "aria-label": `${label}, ${view.pieces.length} pieces`,
      },
      view.pieces.map(pieceTile)
    ),
    element("p", { className: ["tok-view__count"] }, [
      element("strong", {}, [text(String(view.pieces.length))]),
      text(view.pieces.length === 1 ? " piece" : " pieces"),
    ]),
  ]);
}

function ioBlock(side: "in" | "out", label: string, body: Element): Element {
  return element(
    "div",
    { className: ["tok-pipe__io-block"], "data-side": side },
    [line("tok-pipe__io-label", label), body]
  );
}

function pipelinePanel(
  sample: PipelineSample,
  stage: PipelineStage,
  stageIndex: number,
  selected: boolean
): Element {
  const previous = stageIndex === 0 ? null : sample.stages[stageIndex - 1];
  const inputView: PipelineView = previous
    ? previous.output
    : {
        mode: "text",
        value: sample.display ?? sample.input,
        codes: sample.codes,
      };

  return element(
    "section",
    {
      className: ["tok-pipe__panel"],
      "data-tok-pipe-panel": "true",
      "data-sample-id": sample.id,
      "data-stage-index": String(stageIndex),
      "data-kind": stage.kind,
      "data-family": PIPELINE_STAGE_FAMILY[stage.kind],
      hidden: selected ? undefined : true,
    },
    [
      element("div", { className: ["tok-pipe__panel-head"] }, [
        line(
          "tok-lab__eyebrow",
          `Stage ${stageIndex + 1} of 5 / ${sample.title}`
        ),
        element("h3", { className: ["tok-pipe__stage-title"] }, [
          text(stage.title),
        ]),
        line("tok-pipe__job", stage.job),
      ]),
      element("div", { className: ["tok-pipe__io"] }, [
        ioBlock(
          "in",
          stageIndex === 0 ? "Raw input" : "Receives",
          viewBody(inputView, "Stage input")
        ),
        element("div", { className: ["tok-pipe__io-arrow"] }, [flowArrow()]),
        ioBlock("out", "Hands on", viewBody(stage.output, "Stage output")),
      ]),
      element("p", { className: ["tok-pipe__changed"] }, [
        element("strong", {}, [text("What changed: ")]),
        text(stage.changed),
      ]),
      line("tok-pipe__detail", stage.detail),
    ]
  );
}

function railButton(
  stage: PipelineStage,
  stageIndex: number,
  selected: boolean
): Element {
  return element("li", { className: ["tok-pipe__rail-item"] }, [
    element(
      "button",
      {
        type: "button",
        className: ["tok-pipe__rail-button"],
        "data-tok-pipe-stage": String(stageIndex),
        "data-family": PIPELINE_STAGE_FAMILY[stage.kind],
        "aria-pressed": selected ? "true" : "false",
      },
      [
        element("span", { className: ["tok-pipe__rail-num"] }, [
          text(String(stageIndex + 1).padStart(2, "0")),
        ]),
        element("span", { className: ["tok-pipe__rail-name"] }, [
          text(stage.title),
        ]),
      ]
    ),
  ]);
}

function sampleButton(sample: PipelineSample, selected: boolean): Element {
  return element(
    "button",
    {
      type: "button",
      className: ["tok-pipe__sample"],
      "data-tok-pipe-sample": sample.id,
      "data-summary": sample.summary,
      "aria-pressed": selected ? "true" : "false",
    },
    [
      element("span", { className: ["tok-pipe__sample-name"] }, [
        text(sample.title),
      ]),
      element("code", { className: ["tok-pipe__sample-text"] }, [
        text(sample.display ?? sample.input),
      ]),
    ]
  );
}

function navButton(direction: "prev" | "next", label: string): Element {
  return element(
    "button",
    {
      type: "button",
      className: ["tok-pipe__nav"],
      "data-tok-pipe-nav": direction,
      "data-direction": direction,
    },
    [text(label)]
  );
}

function pipelineFromSource(source: string): Element | null {
  const record = parseJson(source);
  if (!record) return null;

  const label = boundedText(record.label, 48) ?? "Interactive pipeline";
  const title = boundedText(record.title, 90);
  const instruction = boundedText(record.instruction, 340);
  const note = boundedText(record.note, 420);
  const samples = Array.isArray(record.samples)
    ? record.samples
        .map(sampleValue)
        .filter((sample): sample is PipelineSample => Boolean(sample))
        .slice(0, 4)
    : [];

  if (!title || !instruction || !note || samples.length < 2) return null;

  const first = samples[0];
  const panels: ElementContent[] = [];
  samples.forEach((sample) => {
    sample.stages.forEach((stage, stageIndex) => {
      panels.push(
        pipelinePanel(
          sample,
          stage,
          stageIndex,
          sample.id === first.id && stageIndex === 0
        )
      );
    });
  });

  return element(
    "section",
    {
      className: ["tok-lab", "tok-pipe"],
      "data-tokenizer-pipeline": "true",
      "data-active-sample": first.id,
      "data-active-stage": "0",
      "aria-label": title,
    },
    [
      labHeader(label, title, instruction),
      element("div", { className: ["tok-pipe__samples"] }, [
        line("tok-lab__control-label", "1. Choose an input string"),
        element(
          "div",
          { className: ["tok-pipe__sample-choices"], role: "group" },
          samples.map((sample, index) => sampleButton(sample, index === 0))
        ),
        line("tok-pipe__sample-summary", first.summary),
      ]),
      element("div", { className: ["tok-pipe__rail-wrap"] }, [
        line("tok-lab__control-label", "2. Step through the stages"),
        element(
          "ol",
          {
            className: ["tok-pipe__rail"],
            role: "group",
            "aria-label": "Tokenizer stages",
          },
          first.stages.map((stage, index) =>
            railButton(stage, index, index === 0)
          )
        ),
      ]),
      element("div", { className: ["tok-pipe__panels"] }, panels),
      element("div", { className: ["tok-pipe__footer"] }, [
        navButton("prev", "Previous stage"),
        statusLine(`${first.title}. Stage 1 of 5: ${first.stages[0].title}.`),
        navButton("next", "Next stage"),
      ]),
      line("tok-lab__note", note),
    ]
  );
}

/* -------------------------------------------------- 2. normalization lab */

type NormalizationVerdict = "kept" | "unified" | "destroyed";

const NORMALIZATION_VERDICTS: NormalizationVerdict[] = [
  "kept",
  "unified",
  "destroyed",
];

const VERDICT_LABEL: Record<NormalizationVerdict, string> = {
  kept: "Untouched",
  unified: "Unified",
  destroyed: "Information lost",
};

type NormalizationCase = {
  id: string;
  title: string;
  input: string;
  codes: string;
  detail: string;
};

type NormalizationResult = {
  caseId: string;
  output: string;
  codes: string;
  verdict: NormalizationVerdict;
  note: string;
};

type NormalizationPreset = {
  id: string;
  title: string;
  steps: string;
  used: string;
  summary: string;
  reversible: boolean;
  reversibleNote: string;
  takeaway: string;
  results: NormalizationResult[];
};

function verdictValue(value: unknown): NormalizationVerdict | null {
  return NORMALIZATION_VERDICTS.includes(value as NormalizationVerdict)
    ? (value as NormalizationVerdict)
    : null;
}

function normalizationCaseValue(value: unknown): NormalizationCase | null {
  const record = recordValue(value);
  if (!record) return null;

  const id = safeId(record.id);
  const title = boundedText(record.title, 72);
  const input = rawText(record.input, 80);
  const codes = boundedText(record.codes, 160);
  const detail = boundedText(record.detail, 340);

  return id && title && input && codes && detail
    ? { id, title, input, codes, detail }
    : null;
}

function normalizationResultValue(value: unknown): NormalizationResult | null {
  const record = recordValue(value);
  if (!record) return null;

  const caseId = safeId(record.caseId);
  const output = rawText(record.output, 80);
  const codes = boundedText(record.codes, 160);
  const verdict = verdictValue(record.verdict);
  const note = boundedText(record.note, 300);

  return caseId && output && codes && verdict && note
    ? { caseId, output, codes, verdict, note }
    : null;
}

function normalizationPresetValue(
  value: unknown,
  cases: NormalizationCase[]
): NormalizationPreset | null {
  const record = recordValue(value);
  if (!record) return null;

  const id = safeId(record.id);
  const title = boundedText(record.title, 60);
  const steps = boundedText(record.steps, 160);
  const used = boundedText(record.used, 120);
  const summary = boundedText(record.summary, 400);
  const reversibleNote = boundedText(record.reversibleNote, 240);
  const takeaway = boundedText(record.takeaway, 400);
  const results = Array.isArray(record.results)
    ? record.results
        .map(normalizationResultValue)
        .filter((item): item is NormalizationResult => Boolean(item))
    : [];

  if (!id || !title || !steps || !used || !summary || !reversibleNote) {
    return null;
  }
  if (!takeaway) return null;

  // Every preset must answer for every case, or the grid would have holes.
  const covered = new Set(results.map((result) => result.caseId));
  if (cases.some((item) => !covered.has(item.id))) return null;

  return {
    id,
    title,
    steps,
    used,
    summary,
    reversible: record.reversible === true,
    reversibleNote,
    takeaway,
    results,
  };
}

function normalizationCell(
  side: "in" | "out",
  label: string,
  value: string,
  codes: string
): Element {
  return element(
    "div",
    { className: ["norm-lab__cell"], "data-side": side },
    [
      line("norm-lab__cell-label", label),
      element("code", { className: ["norm-lab__cell-value"] }, [text(value)]),
      line("norm-lab__cell-codes", codes),
    ]
  );
}

function normalizationRow(
  item: NormalizationCase,
  result: NormalizationResult
): Element {
  return element(
    "li",
    { className: ["norm-lab__row"], "data-verdict": result.verdict },
    [
      element("div", { className: ["norm-lab__row-head"] }, [
        line("norm-lab__case-title", item.title),
        element("span", { className: ["norm-lab__verdict"] }, [
          text(VERDICT_LABEL[result.verdict]),
        ]),
      ]),
      element("div", { className: ["norm-lab__row-io"] }, [
        normalizationCell("in", "Written", item.input, item.codes),
        element("div", { className: ["norm-lab__row-arrow"] }, [flowArrow()]),
        normalizationCell("out", "Normalized", result.output, result.codes),
      ]),
      line("norm-lab__row-note", result.note),
    ]
  );
}

function normalizationPanel(
  preset: NormalizationPreset,
  cases: NormalizationCase[],
  selected: boolean
): Element {
  const byId = new Map(cases.map((item) => [item.id, item]));
  const rows = preset.results
    .map((result) => {
      const item = byId.get(result.caseId);
      return item ? normalizationRow(item, result) : null;
    })
    .filter((row): row is Element => Boolean(row));

  return element(
    "section",
    {
      className: ["norm-lab__panel"],
      "data-norm-panel": "true",
      "data-preset-id": preset.id,
      hidden: selected ? undefined : true,
    },
    [
      element("div", { className: ["norm-lab__panel-head"] }, [
        line("tok-lab__eyebrow", preset.steps),
        element("h3", { className: ["norm-lab__preset-title"] }, [
          text(preset.title),
        ]),
        line("norm-lab__summary", preset.summary),
        element(
          "p",
          {
            className: ["norm-lab__reversible"],
            "data-reversible": preset.reversible ? "true" : "false",
          },
          [
            element("strong", {}, [
              text(preset.reversible ? "Reversible. " : "Not reversible. "),
            ]),
            text(preset.reversibleNote),
          ]
        ),
      ]),
      element(
        "ol",
        {
          className: ["norm-lab__rows"],
          "aria-label": `${preset.title} applied to ${rows.length} inputs`,
        },
        rows
      ),
      element("p", { className: ["norm-lab__takeaway"] }, [
        element("strong", {}, [text("Engineering reading: ")]),
        text(preset.takeaway),
      ]),
    ]
  );
}

function normalizationFromSource(source: string): Element | null {
  const record = parseJson(source);
  if (!record) return null;

  const label = boundedText(record.label, 48) ?? "Interactive comparison";
  const title = boundedText(record.title, 90);
  const instruction = boundedText(record.instruction, 340);
  const note = boundedText(record.note, 420);
  const cases = Array.isArray(record.cases)
    ? record.cases
        .map(normalizationCaseValue)
        .filter((item): item is NormalizationCase => Boolean(item))
        .slice(0, 6)
    : [];

  if (!title || !instruction || !note || cases.length < 2) return null;

  const presets = Array.isArray(record.presets)
    ? record.presets
        .map((preset) => normalizationPresetValue(preset, cases))
        .filter((preset): preset is NormalizationPreset => Boolean(preset))
        .slice(0, 5)
    : [];

  if (presets.length < 2) return null;

  const first = presets[0];

  return element(
    "section",
    {
      className: ["tok-lab", "norm-lab"],
      "data-normalization-lab": "true",
      "data-active-preset": first.id,
      "aria-label": title,
    },
    [
      labHeader(label, title, instruction),
      element("div", { className: ["norm-lab__controls"] }, [
        line("tok-lab__control-label", "Choose a normalizer"),
        element(
          "div",
          { className: ["norm-lab__preset-choices"], role: "group" },
          presets.map((preset, index) =>
            element(
              "button",
              {
                type: "button",
                className: ["norm-lab__preset-choice"],
                "data-norm-preset": preset.id,
                "aria-pressed": index === 0 ? "true" : "false",
              },
              [
                element("span", { className: ["norm-lab__preset-name"] }, [
                  text(preset.title),
                ]),
                element("span", { className: ["norm-lab__preset-used"] }, [
                  text(preset.used),
                ]),
              ]
            )
          )
        ),
      ]),
      element(
        "div",
        { className: ["norm-lab__panels"] },
        presets.map((preset, index) =>
          normalizationPanel(preset, cases, index === 0)
        )
      ),
      statusLine(`Normalizer: ${first.title}.`),
      line("tok-lab__note", note),
    ]
  );
}

/* ------------------------------------------------- 3. token boundary lab */

type BoundaryFrequency = "common" | "uncommon" | "rare";

const BOUNDARY_FREQUENCIES: BoundaryFrequency[] = [
  "common",
  "uncommon",
  "rare",
];

type BoundaryVariant = {
  id: string;
  title: string;
  literal: string;
  spoken: string;
  verdict: string;
  tokens: PipelinePiece[];
  frequency: BoundaryFrequency;
  frequencyNote: string;
  where: string;
  consequence: string;
};

type BoundaryScenario = {
  title: string;
  body: string;
  fix: string;
};

function frequencyValue(value: unknown): BoundaryFrequency | null {
  return BOUNDARY_FREQUENCIES.includes(value as BoundaryFrequency)
    ? (value as BoundaryFrequency)
    : null;
}

function boundaryVariantValue(value: unknown): BoundaryVariant | null {
  const record = recordValue(value);
  if (!record) return null;

  const id = safeId(record.id);
  const title = boundedText(record.title, 60);
  const literal = rawText(record.literal, 60);
  const spoken = boundedText(record.spoken, 90);
  const verdict = boundedText(record.verdict, 90);
  const frequency = frequencyValue(record.frequency);
  const frequencyNote = boundedText(record.frequencyNote, 240);
  const where = boundedText(record.where, 240);
  const consequence = boundedText(record.consequence, 340);
  const tokens = Array.isArray(record.tokens)
    ? record.tokens
        .map(pieceValue)
        .filter((token): token is PipelinePiece => Boolean(token))
        .slice(0, 12)
    : [];

  if (
    !id ||
    !title ||
    !literal ||
    !spoken ||
    !verdict ||
    !frequency ||
    !frequencyNote ||
    !where ||
    !consequence ||
    tokens.length === 0
  ) {
    return null;
  }

  return {
    id,
    title,
    literal,
    spoken,
    verdict,
    tokens,
    frequency,
    frequencyNote,
    where,
    consequence,
  };
}

function scenarioValue(value: unknown): BoundaryScenario | null {
  const record = recordValue(value);
  if (!record) return null;

  const title = boundedText(record.title, 90);
  const body = boundedText(record.body, 700);
  const fix = boundedText(record.fix, 340);

  return title && body && fix ? { title, body, fix } : null;
}

function factRow(term: string, description: string): Element {
  return element("div", { className: ["bound-lab__fact"] }, [
    element("dt", {}, [text(term)]),
    element("dd", {}, [text(description)]),
  ]);
}

function boundaryPanel(
  variant: BoundaryVariant,
  index: number,
  total: number,
  selected: boolean
): Element {
  return element(
    "section",
    {
      className: ["bound-lab__panel"],
      "data-bound-panel": "true",
      "data-variant-id": variant.id,
      "data-frequency": variant.frequency,
      hidden: selected ? undefined : true,
    },
    [
      element("div", { className: ["bound-lab__panel-head"] }, [
        element("div", {}, [
          line("tok-lab__eyebrow", `Variant ${index + 1} of ${total}`),
          element("h3", { className: ["bound-lab__verdict"] }, [
            text(variant.verdict),
          ]),
          line("bound-lab__spoken", variant.spoken),
        ]),
        element("p", { className: ["bound-lab__count"] }, [
          element("strong", {}, [text(String(variant.tokens.length))]),
          text(variant.tokens.length === 1 ? " token" : " tokens"),
        ]),
      ]),
      element(
        "ol",
        {
          className: ["tok-view__pieces", "bound-lab__pieces"],
          "aria-label": `${variant.spoken} split into ${variant.tokens.length} tokens`,
        },
        variant.tokens.map(pieceTile)
      ),
      element("dl", { className: ["bound-lab__facts"] }, [
        factRow("Where it turns up", variant.where),
        factRow("How often the model saw it", variant.frequencyNote),
        factRow("Consequence", variant.consequence),
      ]),
    ]
  );
}

function boundaryFromSource(source: string): Element | null {
  const record = parseJson(source);
  if (!record) return null;

  const label = boundedText(record.label, 48) ?? "Interactive comparison";
  const title = boundedText(record.title, 90);
  const instruction = boundedText(record.instruction, 340);
  const note = boundedText(record.note, 420);
  const scenario = scenarioValue(record.scenario);
  const variants = Array.isArray(record.variants)
    ? record.variants
        .map(boundaryVariantValue)
        .filter((variant): variant is BoundaryVariant => Boolean(variant))
        .slice(0, 6)
    : [];

  if (!title || !instruction || !note || !scenario || variants.length < 3) {
    return null;
  }

  const first = variants[0];

  return element(
    "section",
    {
      className: ["tok-lab", "bound-lab"],
      "data-token-boundary-lab": "true",
      "data-active-variant": first.id,
      "aria-label": title,
    },
    [
      labHeader(label, title, instruction),
      element("div", { className: ["bound-lab__controls"] }, [
        line("tok-lab__control-label", "Choose exactly what the user typed"),
        element(
          "div",
          { className: ["bound-lab__choices"], role: "group" },
          variants.map((variant, index) =>
            element(
              "button",
              {
                type: "button",
                className: ["bound-lab__choice"],
                "data-bound-variant": variant.id,
                "data-frequency": variant.frequency,
                "aria-pressed": index === 0 ? "true" : "false",
                "aria-label": variant.spoken,
              },
              [
                element("code", { className: ["bound-lab__choice-literal"] }, [
                  text(variant.literal),
                ]),
                element("span", { className: ["bound-lab__choice-title"] }, [
                  text(variant.title),
                ]),
              ]
            )
          )
        ),
      ]),
      element(
        "div",
        { className: ["bound-lab__panels"] },
        variants.map((variant, index) =>
          boundaryPanel(variant, index, variants.length, index === 0)
        )
      ),
      element("aside", { className: ["bound-lab__scenario"] }, [
        line("tok-lab__control-label", "The bug this causes"),
        element("h4", { className: ["bound-lab__scenario-title"] }, [
          text(scenario.title),
        ]),
        line("bound-lab__scenario-body", scenario.body),
        element("p", { className: ["bound-lab__scenario-fix"] }, [
          element("strong", {}, [text("Fix: ")]),
          text(scenario.fix),
        ]),
      ]),
      statusLine(`${first.spoken}. ${first.verdict}.`),
      line("tok-lab__note", note),
    ]
  );
}

/* ---------------------------------------------------------------- plugin */

const BUILDERS: Record<string, (source: string) => Element | null> = {
  "language-tokenizer-pipeline": pipelineFromSource,
  "language-normalization-lab": normalizationFromSource,
  "language-token-boundary-lab": boundaryFromSource,
};

/** Render the three Tokenizers-section fences as semantic, printable HTML. */
export function rehypeTokenizerAnatomyLabs() {
  return (tree: HastRoot) => {
    visit(tree, "element", (node: Element, index, parent) => {
      if (!parent || typeof index !== "number") return;

      const fence = fenceSource(node);
      if (!fence) return;

      const language = fence.classes.find((name) => name in BUILDERS);
      if (!language) return;

      const block = BUILDERS[language](fence.source);
      if (!block) return;

      parent.children[index] = block;
    });
  };
}
