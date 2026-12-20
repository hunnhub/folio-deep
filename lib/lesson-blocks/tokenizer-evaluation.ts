import { visit } from "unist-util-visit";
import type { Element, ElementContent, Root as HastRoot } from "hast";
import { element, fenceSource, stringValue, text } from "./hast";

/**
 * Teaching blocks for the tokenizer evaluation lesson.
 *
 * Same contract as the rest of the Tokenizers section: the server renders every
 * panel as real HTML, so the lesson reads with JavaScript off and prints in
 * full. `components/tokenizer-evaluation-labs.tsx` only decides what is visible
 * and moves the two chart markers.
 *
 * - tokenizer-bench   five shipped tokenizers measured on six real inputs
 * - vocab-curve       what each doubling of the vocabulary buys, and costs
 * - vocab-surgery     four ways to fix a tokenizer that does not fit
 *
 * Styling lives in `app/learn/tokenizer-evaluation.css`, which builds on the
 * shared `.tok-lab` shell defined in `app/learn/tokenizer-anatomy.css`.
 */

/* ------------------------------------------------------------------ shared */

/**
 * Four states, four hues, meaning the same thing in all three labs:
 *   lean   green   a good outcome, at or near the best available
 *   fair   steel   unremarkable, the neutral middle
 *   heavy  gold    a real cost, paid in tokens or in parameters
 *   lossy  rust    information destroyed, or a guarantee broken
 * Nothing else in these labs is tinted.
 */
type State = "lean" | "fair" | "heavy" | "lossy";

const STATES: State[] = ["lean", "fair", "heavy", "lossy"];

function recordValue(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function boundedText(value: unknown, maximum: number): string | null {
  const copy = stringValue(value);
  return copy && copy.length <= maximum ? copy : null;
}

/** Specimens carry their own whitespace, so only the length is bounded. */
function rawText(value: unknown, maximum: number): string | null {
  if (typeof value !== "string" || value.length === 0) return null;
  return value.length <= maximum ? value : null;
}

/** A field the author may legitimately leave out. */
function optionalText(value: unknown, maximum: number): string | null {
  return value === null || value === undefined
    ? null
    : boundedText(value, maximum);
}

function safeId(value: unknown): string | null {
  const id = stringValue(value);
  return id && /^[a-z0-9-]{1,48}$/.test(id) ? id : null;
}

function stateValue(value: unknown): State | null {
  return STATES.includes(value as State) ? (value as State) : null;
}

function shareValue(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return value >= 0 && value <= 100 ? Math.round(value) : null;
}

function coordValue(value: unknown, maximum: number): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return value >= 0 && value <= maximum ? value : null;
}

/** An SVG path is machine-generated, so it is checked against its own grammar. */
function pathValue(value: unknown): string | null {
  const copy = stringValue(value);
  if (!copy || copy.length > 4000) return null;
  return /^[ML][0-9.\-, LM]*$/.test(copy) ? copy : null;
}

function boundedList(
  value: unknown,
  maximum: number,
  cap: number
): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => boundedText(item, maximum))
    .filter((item): item is string => item !== null)
    .slice(0, cap);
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

/**
 * A measured quantity drawn as a bar. The width is a custom property rather
 * than an inline width so the stylesheet owns the animation.
 */
function meter(share: number, label: string): Element {
  return element(
    "div",
    { className: ["tok-meter"], role: "img", "aria-label": label },
    [
      element("div", {
        className: ["tok-meter__fill"],
        style: `--bar-share: ${share}`,
      }),
    ]
  );
}

function choiceButton(
  attribute: string,
  id: string,
  className: string,
  spoken: string,
  selected: boolean,
  children: ElementContent[]
): Element {
  return element(
    "button",
    {
      type: "button",
      className: [className],
      [attribute]: id,
      "aria-pressed": selected ? "true" : "false",
      "aria-label": spoken,
    },
    children
  );
}

/* ----------------------------------------------------------- 1. the bench */

type BenchEngine = {
  id: string;
  name: string;
  year: string;
  algorithm: string;
  vocab: string;
  note: string;
};

type BenchRow = {
  engine: string;
  tokens: string;
  perToken: string;
  premium: string | null;
  lost: string | null;
  share: number;
  state: State;
  detail: string;
};

type BenchSample = {
  id: string;
  caption: string;
  title: string;
  spoken: string;
  specimen: string;
  facts: string;
  rows: BenchRow[];
  reading: string;
};

function benchEngineValue(value: unknown): BenchEngine | null {
  const record = recordValue(value);
  if (!record) return null;

  const id = safeId(record.id);
  const name = boundedText(record.name, 24);
  const year = boundedText(record.year, 8);
  const algorithm = boundedText(record.algorithm, 24);
  const vocab = boundedText(record.vocab, 12);
  const note = boundedText(record.note, 220);

  if (!id || !name || !year || !algorithm || !vocab || !note) return null;
  return { id, name, year, algorithm, vocab, note };
}

function benchRowValue(value: unknown, known: Set<string>): BenchRow | null {
  const record = recordValue(value);
  if (!record) return null;

  const engine = safeId(record.engine);
  const tokens = boundedText(record.tokens, 10);
  const perToken = boundedText(record.perToken, 8);
  const state = stateValue(record.state);
  const share = shareValue(record.share);
  const detail = boundedText(record.detail, 240);

  if (!engine || !known.has(engine)) return null;
  if (!tokens || !perToken || !state || share === null || !detail) return null;

  return {
    engine,
    tokens,
    perToken,
    premium: optionalText(record.premium, 10),
    lost: optionalText(record.lost, 6),
    share,
    state,
    detail,
  };
}

function benchSampleValue(
  value: unknown,
  known: Set<string>
): BenchSample | null {
  const record = recordValue(value);
  if (!record) return null;

  const id = safeId(record.id);
  const caption = boundedText(record.caption, 24);
  const title = boundedText(record.title, 60);
  const spoken = boundedText(record.spoken, 110);
  const specimen = rawText(record.text, 420);
  const facts = boundedText(record.facts, 60);
  const reading = boundedText(record.reading, 440);
  const rows = Array.isArray(record.rows)
    ? record.rows
        .map((row) => benchRowValue(row, known))
        .filter((row): row is BenchRow => row !== null)
    : [];

  if (!id || !caption || !title || !spoken || !specimen) return null;
  if (!facts || !reading || rows.length !== known.size) return null;

  return { id, caption, title, spoken, specimen, facts, rows, reading };
}

function benchRow(row: BenchRow, engine: BenchEngine): Element {
  const figures: ElementContent[] = [
    element("span", { className: ["tok-bench__tokens"] }, [
      element("strong", {}, [text(row.tokens)]),
      text(" tokens"),
    ]),
    element("span", { className: ["tok-bench__figure"] }, [
      text(`${row.perToken} chars per token`),
    ]),
  ];

  if (row.premium) {
    figures.push(
      element("span", { className: ["tok-bench__figure"] }, [
        text(`${row.premium} of its own English count`),
      ])
    );
  }

  if (row.lost) {
    figures.push(
      element("span", { className: ["tok-bench__lost"] }, [
        text(`${row.lost} unknown`),
      ])
    );
  }

  return element("li", { className: ["tok-bench__row"], "data-state": row.state }, [
    element("div", { className: ["tok-bench__engine"] }, [
      element("span", { className: ["tok-bench__engine-name"] }, [
        text(engine.name),
      ]),
      element("span", { className: ["tok-bench__engine-meta"] }, [
        text(`${engine.year} · ${engine.algorithm} · ${engine.vocab}`),
      ]),
    ]),
    meter(row.share, `${row.tokens} tokens`),
    element("div", { className: ["tok-bench__figures"] }, figures),
    line("tok-bench__detail", row.detail),
  ]);
}

function benchPanel(
  sample: BenchSample,
  engines: BenchEngine[],
  selected: boolean
): Element {
  const byId = new Map(engines.map((engine) => [engine.id, engine]));

  return element(
    "div",
    {
      className: ["tok-bench__panel"],
      "data-sample-id": sample.id,
      ...(selected ? {} : { hidden: true }),
    },
    [
      element("div", { className: ["tok-bench__specimen"] }, [
        line("tok-lab__eyebrow", sample.title),
        element("code", { className: ["tok-bench__text"] }, [
          text(sample.specimen),
        ]),
        line("tok-bench__facts", sample.facts),
      ]),
      element(
        "ol",
        { className: ["tok-bench__rows"], "aria-label": "Token counts" },
        sample.rows.map((row) => benchRow(row, byId.get(row.engine) as BenchEngine))
      ),
      line("tok-bench__reading", sample.reading),
    ]
  );
}

function benchFromSource(source: string): Element | null {
  const record = parseJson(source);
  if (!record) return null;

  const label = boundedText(record.label, 48) ?? "Interactive benchmark";
  const title = boundedText(record.title, 90);
  const instruction = boundedText(record.instruction, 400);
  const note = boundedText(record.note, 560);
  const engines = Array.isArray(record.engines)
    ? record.engines
        .map(benchEngineValue)
        .filter((engine): engine is BenchEngine => engine !== null)
        .slice(0, 6)
    : [];

  if (!title || !instruction || !note || engines.length < 3) return null;

  const known = new Set(engines.map((engine) => engine.id));
  const samples = Array.isArray(record.samples)
    ? record.samples
        .map((sample) => benchSampleValue(sample, known))
        .filter((sample): sample is BenchSample => sample !== null)
        .slice(0, 8)
    : [];

  if (samples.length < 3) return null;
  const first = samples[0];

  return element(
    "section",
    {
      className: ["tok-lab", "tok-bench"],
      "data-tokenizer-bench": "true",
      "data-active-sample": first.id,
      "aria-label": title,
    },
    [
      labHeader(label, title, instruction),
      element("div", { className: ["tok-bench__lineup"] }, [
        line("tok-lab__control-label", "The five tokenizers on the bench"),
        element(
          "dl",
          { className: ["tok-bench__engines"] },
          engines.flatMap((engine) => [
            element("dt", { className: ["tok-bench__engine-title"] }, [
              text(engine.name),
              element("span", { className: ["tok-bench__engine-meta"] }, [
                text(`${engine.year} · ${engine.algorithm} · ${engine.vocab}`),
              ]),
            ]),
            element("dd", {}, [text(engine.note)]),
          ])
        ),
      ]),
      element("div", { className: ["tok-bench__controls"] }, [
        line("tok-lab__control-label", "Choose an input"),
        element(
          "div",
          { className: ["tok-bench__choices"], role: "group" },
          samples.map((sample, index) =>
            choiceButton(
              "data-bench-sample",
              sample.id,
              "tok-bench__choice",
              sample.spoken,
              index === 0,
              [
                element("span", { className: ["tok-bench__choice-caption"] }, [
                  text(sample.caption),
                ]),
              ]
            )
          )
        ),
      ]),
      element(
        "div",
        { className: ["tok-bench__panels"] },
        samples.map((sample, index) =>
          benchPanel(sample, engines, index === 0)
        )
      ),
      statusLine(`${first.spoken}. ${first.facts}.`),
      line("tok-lab__note", note),
    ]
  );
}

/* ----------------------------------------------------------- 2. the curve */

type CurveStep = {
  id: string;
  caption: string;
  vocab: string;
  actual: string | null;
  x: number;
  gainY: number;
  costY: number;
  charsPerToken: string;
  delta: string;
  params: string;
  share: string;
  docTokens: string;
  marginal: string | null;
  spoken: string;
  headline: string;
  detail: string;
};

type CurveChart = {
  width: number;
  height: number;
  gainPath: string;
  costPath: string;
  gainLabel: string;
  costLabel: string;
  baseline: number;
  left: number;
  right: number;
};

function curveStepValue(value: unknown, chart: CurveChart): CurveStep | null {
  const record = recordValue(value);
  if (!record) return null;

  const id = safeId(record.id);
  const caption = boundedText(record.caption, 8);
  const vocab = boundedText(record.vocab, 12);
  const x = coordValue(record.x, chart.width);
  const gainY = coordValue(record.gainY, chart.height);
  const costY = coordValue(record.costY, chart.height);
  const charsPerToken = boundedText(record.charsPerToken, 10);
  const delta = boundedText(record.delta, 90);
  const params = boundedText(record.params, 10);
  const share = boundedText(record.share, 10);
  const docTokens = boundedText(record.docTokens, 12);
  const spoken = boundedText(record.spoken, 60);
  const headline = boundedText(record.headline, 60);
  const detail = boundedText(record.detail, 400);

  if (!id || !caption || !vocab || x === null) return null;
  if (gainY === null || costY === null) return null;
  if (!charsPerToken || !delta || !params || !share || !docTokens) return null;
  if (!spoken || !headline || !detail) return null;

  return {
    id,
    caption,
    vocab,
    actual: optionalText(record.actual, 12),
    x,
    gainY,
    costY,
    charsPerToken,
    delta,
    params,
    share,
    docTokens,
    marginal: optionalText(record.marginal, 80),
    spoken,
    headline,
    detail,
  };
}

function curveChartValue(value: unknown): CurveChart | null {
  const record = recordValue(value);
  if (!record) return null;

  const width = coordValue(record.width, 2000);
  const height = coordValue(record.height, 2000);
  const gainPath = pathValue(record.gainPath);
  const costPath = pathValue(record.costPath);
  const gainLabel = boundedText(record.gainLabel, 60);
  const costLabel = boundedText(record.costLabel, 60);

  if (!width || !height || !gainPath || !costPath) return null;
  if (!gainLabel || !costLabel) return null;

  const baseline = coordValue(record.baseline, height);
  const left = coordValue(record.left, width);
  const right = coordValue(record.right, width);
  if (baseline === null || left === null || right === null) return null;

  return {
    width,
    height,
    gainPath,
    costPath,
    gainLabel,
    costLabel,
    baseline,
    left,
    right,
  };
}

/** A marker the enhancer slides along its line. Its resting place is step one. */
function curveMarker(series: "gain" | "cost", step: CurveStep): Element {
  const y = series === "gain" ? step.gainY : step.costY;
  return element(
    "g",
    {
      className: ["tok-curve__marker"],
      "data-series": series,
      style: `transform: translate(${step.x}px, ${y}px)`,
    },
    [
      element("circle", { className: ["tok-curve__marker-halo"], r: 9 }),
      element("circle", { className: ["tok-curve__marker-dot"], r: 4.5 }),
    ]
  );
}

function curveSvg(chart: CurveChart, steps: CurveStep[]): Element {
  const first = steps[0];

  const dots = steps.flatMap((step) => [
    element("circle", {
      className: ["tok-curve__dot"],
      "data-series": "gain",
      cx: step.x,
      cy: step.gainY,
      r: 2.5,
    }),
    element("circle", {
      className: ["tok-curve__dot"],
      "data-series": "cost",
      cx: step.x,
      cy: step.costY,
      r: 2.5,
    }),
  ]);

  const ticks = steps.map((step) =>
    element(
      "text",
      {
        className: ["tok-curve__tick"],
        x: step.x,
        y: chart.baseline + 20,
        "text-anchor": "middle",
      },
      [text(step.caption)]
    )
  );

  return element(
    "svg",
    {
      className: ["tok-curve__svg"],
      viewBox: `0 0 ${chart.width} ${chart.height}`,
      role: "img",
      "aria-label": `${chart.gainLabel} and ${chart.costLabel}, plotted against vocabulary size from ${steps[0].vocab} to ${steps[steps.length - 1].vocab}.`,
    },
    [
      element("line", {
        className: ["tok-curve__axis"],
        x1: chart.left,
        y1: chart.baseline,
        x2: chart.right,
        y2: chart.baseline,
      }),
      element("line", {
        className: ["tok-curve__sweep"],
        x1: 0,
        y1: 14,
        x2: 0,
        y2: chart.baseline,
        style: `transform: translateX(${first.x}px)`,
      }),
      element("path", {
        className: ["tok-curve__line"],
        "data-series": "cost",
        d: chart.costPath,
      }),
      element("path", {
        className: ["tok-curve__line"],
        "data-series": "gain",
        d: chart.gainPath,
      }),
      ...dots,
      curveMarker("cost", first),
      curveMarker("gain", first),
      ...ticks,
    ]
  );
}

function curveFigure(step: CurveStep, label: string, value: string): Element {
  return element("div", { className: ["tok-curve__figure"] }, [
    element("dt", { className: ["tok-lab__eyebrow"] }, [text(label)]),
    element("dd", { className: ["tok-curve__figure-value"] }, [text(value)]),
  ]);
}

function curvePanel(
  step: CurveStep,
  index: number,
  total: number,
  selected: boolean
): Element {
  const figures: Element[] = [
    curveFigure(step, "Characters per token", step.charsPerToken),
    curveFigure(step, "Vocabulary parameters", step.params),
    curveFigure(step, "Share of the model", step.share),
    curveFigure(step, "Tokens per 100,000 characters", step.docTokens),
  ];

  const asides: ElementContent[] = [line("tok-curve__delta", step.delta)];
  if (step.marginal) {
    asides.push(line("tok-curve__marginal", `Marginal price: ${step.marginal}.`));
  }

  return element(
    "div",
    {
      className: ["tok-curve__panel"],
      "data-step-id": step.id,
      "data-spoken": step.actual
        ? `${step.spoken}, trainer produced ${step.actual}`
        : step.spoken,
      "data-x": String(step.x),
      "data-gain-y": String(step.gainY),
      "data-cost-y": String(step.costY),
      ...(selected ? {} : { hidden: true }),
    },
    [
      line("tok-lab__eyebrow", `Step ${index + 1} of ${total}`),
      element("p", { className: ["tok-curve__vocab"] }, [
        text(`Vocabulary of ${step.vocab}`),
        ...(step.actual
          ? [
              element("span", { className: ["tok-curve__actual"] }, [
                text(`trainer produced ${step.actual}`),
              ]),
            ]
          : []),
      ]),
      line("tok-curve__headline", step.headline),
      element("dl", { className: ["tok-curve__figures"] }, figures),
      element("div", { className: ["tok-curve__asides"] }, asides),
      line("tok-curve__detail", step.detail),
    ]
  );
}

function curveFromSource(source: string): Element | null {
  const record = parseJson(source);
  if (!record) return null;

  const label = boundedText(record.label, 48) ?? "Interactive measurement";
  const title = boundedText(record.title, 90);
  const instruction = boundedText(record.instruction, 400);
  const corpus = boundedText(record.corpus, 200);
  const note = boundedText(record.note, 560);
  const chart = curveChartValue(record.chart);

  if (!title || !instruction || !corpus || !note || !chart) return null;

  const steps = Array.isArray(record.steps)
    ? record.steps
        .map((step) => curveStepValue(step, chart))
        .filter((step): step is CurveStep => step !== null)
        .slice(0, 10)
    : [];

  if (steps.length < 4) return null;
  const first = steps[0];

  return element(
    "section",
    {
      className: ["tok-lab", "tok-curve"],
      "data-vocab-curve": "true",
      "data-active-step": first.id,
      "aria-label": title,
    },
    [
      labHeader(label, title, instruction),
      element("figure", { className: ["tok-curve__chart"] }, [
        curveSvg(chart, steps),
        element("figcaption", { className: ["tok-curve__legend"] }, [
          element("span", { "data-series": "gain" }, [text(chart.gainLabel)]),
          element("span", { "data-series": "cost" }, [text(chart.costLabel)]),
        ]),
      ]),
      element("div", { className: ["tok-curve__controls"] }, [
        line("tok-lab__control-label", "Choose a vocabulary size"),
        element(
          "div",
          { className: ["tok-curve__steps"], role: "group" },
          steps.map((step, index) =>
            choiceButton(
              "data-curve-step",
              step.id,
              "tok-curve__step",
              step.spoken,
              index === 0,
              [text(step.caption)]
            )
          )
        ),
      ]),
      element(
        "div",
        { className: ["tok-curve__panels"] },
        steps.map((step, index) =>
          curvePanel(step, index, steps.length, index === 0)
        )
      ),
      element("footer", { className: ["tok-curve__footer"] }, [
        statusLine(`${first.spoken}. ${first.headline}.`),
      ]),
      line("tok-curve__corpus", corpus),
      line("tok-lab__note", note),
    ]
  );
}

/* --------------------------------------------------------- 3. the surgery */

type SurgeryField = {
  name: string;
  literal: string;
  gloss: string;
  tokens: string;
  share: number;
  state: State;
};

type SurgeryRoute = {
  id: string;
  name: string;
  price: string;
  spoken: string;
  headline: string;
  result: string;
  state: State;
  get: string[];
  pay: string[];
  breaks: string[];
  when: string;
};

function surgeryFieldValue(value: unknown): SurgeryField | null {
  const record = recordValue(value);
  if (!record) return null;

  const name = boundedText(record.name, 16);
  const literal = rawText(record.literal, 60);
  const gloss = boundedText(record.gloss, 60);
  const tokens = boundedText(record.tokens, 6);
  const share = shareValue(record.share);
  const state = stateValue(record.state);

  if (!name || !literal || !gloss || !tokens) return null;
  if (share === null || !state) return null;

  return { name, literal, gloss, tokens, share, state };
}

function surgeryRouteValue(value: unknown): SurgeryRoute | null {
  const record = recordValue(value);
  if (!record) return null;

  const id = safeId(record.id);
  const name = boundedText(record.name, 40);
  const price = boundedText(record.price, 32);
  const spoken = boundedText(record.spoken, 90);
  const headline = boundedText(record.headline, 60);
  const result = boundedText(record.result, 90);
  const state = stateValue(record.state);
  const when = boundedText(record.when, 320);
  const got = boundedList(record.get, 300, 4);
  const pay = boundedList(record.pay, 300, 4);
  const breaks = boundedList(record.breaks, 300, 4);

  if (!id || !name || !price || !spoken || !headline || !result) return null;
  if (!state || !when) return null;
  if (got.length === 0 || pay.length === 0 || breaks.length === 0) return null;

  return { id, name, price, spoken, headline, result, state, get: got, pay, breaks, when };
}

function surgeryLedger(label: string, items: string[]): Element {
  return element("div", { className: ["tok-surgery__ledger-row"] }, [
    element("dt", { className: ["tok-lab__eyebrow"] }, [text(label)]),
    element(
      "dd",
      {},
      items.map((item) => line("tok-surgery__ledger-item", item))
    ),
  ]);
}

function surgeryPanel(
  route: SurgeryRoute,
  index: number,
  total: number,
  selected: boolean
): Element {
  return element(
    "div",
    {
      className: ["tok-surgery__panel"],
      "data-route-id": route.id,
      "data-state": route.state,
      ...(selected ? {} : { hidden: true }),
    },
    [
      line("tok-lab__eyebrow", `Route ${index + 1} of ${total} · ${route.price}`),
      line("tok-surgery__headline", route.headline),
      line("tok-surgery__result", route.result),
      element("dl", { className: ["tok-surgery__ledger"] }, [
        surgeryLedger("What you get", route.get),
        surgeryLedger("What you pay", route.pay),
        surgeryLedger("What breaks", route.breaks),
      ]),
      element("p", { className: ["tok-surgery__when"] }, [
        element("strong", {}, [text("When to reach for it: ")]),
        text(route.when),
      ]),
    ]
  );
}

function surgeryFromSource(source: string): Element | null {
  const record = parseJson(source);
  if (!record) return null;

  const label = boundedText(record.label, 48) ?? "Interactive comparison";
  const title = boundedText(record.title, 90);
  const instruction = boundedText(record.instruction, 400);
  const note = boundedText(record.note, 560);
  const breakdown = recordValue(record.breakdown);

  if (!title || !instruction || !note || !breakdown) return null;

  const caption = boundedText(breakdown.caption, 60);
  const specimen = rawText(breakdown.line, 420);
  const totalCopy = boundedText(breakdown.total, 40);
  const fields = Array.isArray(breakdown.fields)
    ? breakdown.fields
        .map(surgeryFieldValue)
        .filter((field): field is SurgeryField => field !== null)
        .slice(0, 10)
    : [];

  if (!caption || !specimen || !totalCopy || fields.length < 4) return null;

  const routes = Array.isArray(record.routes)
    ? record.routes
        .map(surgeryRouteValue)
        .filter((route): route is SurgeryRoute => route !== null)
        .slice(0, 6)
    : [];

  if (routes.length < 3) return null;
  const first = routes[0];

  return element(
    "section",
    {
      className: ["tok-lab", "tok-surgery"],
      "data-vocab-surgery": "true",
      "data-active-route": first.id,
      "aria-label": title,
    },
    [
      labHeader(label, title, instruction),
      element("div", { className: ["tok-surgery__breakdown"] }, [
        line("tok-lab__control-label", caption),
        element("code", { className: ["tok-surgery__line"] }, [text(specimen)]),
        element(
          "ol",
          { className: ["tok-surgery__fields"], "aria-label": caption },
          fields.map((field) =>
            element(
              "li",
              { className: ["tok-surgery__field"], "data-state": field.state },
              [
                element("div", { className: ["tok-surgery__field-head"] }, [
                  element("code", { className: ["tok-surgery__field-literal"] }, [
                    text(field.literal),
                  ]),
                  element("span", { className: ["tok-surgery__field-gloss"] }, [
                    text(field.gloss),
                  ]),
                ]),
                meter(field.share, `${field.tokens} tokens`),
                element("span", { className: ["tok-surgery__field-count"] }, [
                  element("strong", {}, [text(field.tokens)]),
                  text(" tok"),
                ]),
              ]
            )
          )
        ),
        line("tok-surgery__total", totalCopy),
      ]),
      element("div", { className: ["tok-surgery__controls"] }, [
        line("tok-lab__control-label", "Choose a route"),
        element(
          "div",
          { className: ["tok-surgery__choices"], role: "group" },
          routes.map((route, index) =>
            choiceButton(
              "data-surgery-route",
              route.id,
              "tok-surgery__choice",
              route.spoken,
              index === 0,
              [
                element("span", { className: ["tok-surgery__choice-name"] }, [
                  text(route.name),
                ]),
                element("span", { className: ["tok-surgery__choice-price"] }, [
                  text(route.price),
                ]),
              ]
            )
          )
        ),
      ]),
      element(
        "div",
        { className: ["tok-surgery__panels"] },
        routes.map((route, index) =>
          surgeryPanel(route, index, routes.length, index === 0)
        )
      ),
      statusLine(`${first.spoken}. ${first.headline}.`),
      line("tok-lab__note", note),
    ]
  );
}

/* ---------------------------------------------------------------- plugin */

const BUILDERS: Record<string, (source: string) => Element | null> = {
  "language-tokenizer-bench": benchFromSource,
  "language-vocab-curve": curveFromSource,
  "language-vocab-surgery": surgeryFromSource,
};

/** Render the three evaluation fences as semantic, printable HTML. */
export function rehypeTokenizerEvaluationLabs() {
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
