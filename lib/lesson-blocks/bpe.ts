import { visit } from "unist-util-visit";
import type { Element, Root as HastRoot } from "hast";
import { element, fenceSource, stringValue, text } from "./hast";

/**
 * Teaching blocks for the Byte Pair Encoding lesson.
 *
 * Same contract as the rest of the Tokenizers section: the server renders every
 * panel as real HTML, so the lesson reads correctly with JavaScript off and
 * prints in full. `components/bpe-labs.tsx` only decides which panel is shown.
 *
 * - bpe-trainer   step through BPE training, one merge at a time
 * - bpe-encoder   replay a finished merge table over a single word
 * - bpe-bytes     text to code points to UTF-8 bytes to the 256 byte symbols
 *
 * Styling lives in `app/learn/bpe-lab.css`, which builds on the shared
 * `.tok-lab` shell defined in `app/learn/tokenizer-anatomy.css`.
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

/** Whitespace is data in this lesson, so only the length is bounded. */
function rawText(value: unknown, maximum: number): string | null {
  if (typeof value !== "string" || value.length === 0) return null;
  return value.length <= maximum ? value : null;
}

function optionalText(value: unknown, maximum: number): string | undefined {
  return boundedText(value, maximum) ?? undefined;
}

/** An id safe to drop into a DOM attribute and a CSS.escape selector. */
function safeId(value: unknown): string | null {
  const id = stringValue(value);
  return id && /^[a-z0-9-]{1,48}$/.test(id) ? id : null;
}

function countValue(value: unknown, maximum: number): number | null {
  if (typeof value !== "number" || !Number.isInteger(value)) return null;
  return value >= 0 && value <= maximum ? value : null;
}

function rawList(value: unknown, maximum: number, cap: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => rawText(item, maximum))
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
 * A piece of a split word. `state` is the only thing colour reads:
 *   plain  a symbol that was already there
 *   fresh  the symbol this merge just created
 *   lost   a symbol the vocabulary cannot represent
 */
type PieceState = "plain" | "fresh" | "lost";

function pieceTile(label: string, state: PieceState, index: number): Element {
  return element(
    "li",
    {
      className: ["tok-piece", "bpe-piece"],
      "data-piece-state": state,
      style: `--piece-order: ${Math.min(index, 18)}`,
    },
    [element("code", { className: ["tok-piece__label"] }, [text(label)])]
  );
}

function pieceRow(
  pieces: string[],
  fresh: string | undefined,
  lost: string[],
  label: string
): Element {
  return element(
    "ol",
    { className: ["bpe-pieces"], "aria-label": label },
    pieces.map((piece, index) =>
      pieceTile(
        piece,
        lost.includes(piece) ? "lost" : piece === fresh ? "fresh" : "plain",
        index
      )
    )
  );
}

/** A term/description pair, used for the small fact lists under a panel. */
function factRow(term: string, description: string): Element {
  return element("div", { className: ["bpe-fact"] }, [
    element("dt", {}, [text(term)]),
    element("dd", {}, [text(description)]),
  ]);
}

/* --------------------------------------------------------- 1. bpe trainer */

type MergeRule = {
  left: string;
  right: string;
  result: string;
  count: number;
};

type PairCount = {
  left: string;
  right: string;
  count: number;
  winner: boolean;
};

type WordSplit = {
  word: string;
  count: number;
  pieces: string[];
};

type TrainerStat = {
  term: string;
  value: string;
};

type TrainerStep = {
  id: string;
  rule: MergeRule | null;
  headline: string;
  detail: string;
  fresh?: string;
  splits: WordSplit[];
  pairsLabel: string;
  pairs: PairCount[];
  verdict: string;
  stats: TrainerStat[];
};

function mergeRuleValue(value: unknown): MergeRule | null {
  const record = recordValue(value);
  if (!record) return null;

  const left = rawText(record.left, 24);
  const right = rawText(record.right, 24);
  const result = rawText(record.result, 40);
  const count = countValue(record.count, 1_000_000);

  if (!left || !right || !result || count === null) return null;
  return { left, right, result, count };
}

function pairCountValue(value: unknown): PairCount | null {
  const record = recordValue(value);
  if (!record) return null;

  const left = rawText(record.left, 24);
  const right = rawText(record.right, 24);
  const count = countValue(record.count, 1_000_000);

  if (!left || !right || count === null) return null;
  return { left, right, count, winner: record.winner === true };
}

function wordSplitValue(value: unknown): WordSplit | null {
  const record = recordValue(value);
  if (!record) return null;

  const word = rawText(record.word, 40);
  const count = countValue(record.count, 1_000_000);
  const pieces = rawList(record.pieces, 40, 16);

  if (!word || count === null || pieces.length === 0) return null;
  return { word, count, pieces };
}

function statValue(value: unknown): TrainerStat | null {
  const record = recordValue(value);
  if (!record) return null;

  const term = boundedText(record.term, 40);
  const copy = boundedText(record.value, 60);
  return term && copy ? { term, value: copy } : null;
}

function trainerStepValue(value: unknown): TrainerStep | null {
  const record = recordValue(value);
  if (!record) return null;

  const id = safeId(record.id);
  const headline = boundedText(record.headline, 90);
  const detail = boundedText(record.detail, 700);
  const pairsLabel = boundedText(record.pairsLabel, 90);
  const verdict = boundedText(record.verdict, 340);

  const splits = Array.isArray(record.splits)
    ? record.splits
        .map(wordSplitValue)
        .filter((split): split is WordSplit => Boolean(split))
        .slice(0, 12)
    : [];
  const pairs = Array.isArray(record.pairs)
    ? record.pairs
        .map(pairCountValue)
        .filter((pair): pair is PairCount => Boolean(pair))
        .slice(0, 14)
    : [];
  const stats = Array.isArray(record.stats)
    ? record.stats
        .map(statValue)
        .filter((stat): stat is TrainerStat => Boolean(stat))
        .slice(0, 4)
    : [];

  if (
    !id ||
    !headline ||
    !detail ||
    !pairsLabel ||
    !verdict ||
    splits.length === 0 ||
    pairs.length === 0 ||
    stats.length === 0
  ) {
    return null;
  }

  // `rule` is absent on the opening step and required on every other one; the
  // builder below enforces which is which.
  return {
    id,
    rule: mergeRuleValue(record.rule),
    headline,
    detail,
    fresh: rawText(record.fresh, 40) ?? undefined,
    splits,
    pairsLabel,
    pairs,
    verdict,
    stats,
  };
}

/** The visual shape of a merge rule, shared by the trainer and the encoder. */
function ruleChip(
  rule: { left: string; right: string; result: string },
  extra: string[] = []
): Element {
  return element("p", { className: ["bpe-rule", ...extra] }, [
    element("code", { className: ["bpe-rule__part"] }, [text(rule.left)]),
    element("span", { className: ["bpe-rule__plus"], "aria-hidden": "true" }, [
      text("+"),
    ]),
    element("code", { className: ["bpe-rule__part"] }, [text(rule.right)]),
    element("span", { className: ["bpe-rule__arrow"], "aria-hidden": "true" }, [
      text("→"),
    ]),
    element("code", { className: ["bpe-rule__result"] }, [text(rule.result)]),
  ]);
}

function pairBar(pair: PairCount, maximum: number): Element {
  const share = maximum > 0 ? Math.round((pair.count / maximum) * 100) : 0;
  return element(
    "li",
    {
      className: ["bpe-pair"],
      "data-winner": pair.winner ? "true" : "false",
      style: `--pair-share: ${share}%`,
    },
    [
      element("span", { className: ["bpe-pair__name"] }, [
        element("code", {}, [text(pair.left)]),
        element("span", { "aria-hidden": "true" }, [text(" + ")]),
        element("code", {}, [text(pair.right)]),
      ]),
      element("span", { className: ["bpe-pair__track"], "aria-hidden": "true" }, [
        element("span", { className: ["bpe-pair__fill"] }, []),
      ]),
      element("span", { className: ["bpe-pair__count"] }, [
        text(String(pair.count)),
      ]),
    ]
  );
}

function splitRow(split: WordSplit, fresh: string | undefined): Element {
  return element("li", { className: ["bpe-split"] }, [
    element("span", { className: ["bpe-split__word"] }, [
      element("code", {}, [text(split.word)]),
      element("span", { className: ["bpe-split__freq"] }, [
        text(`×${split.count}`),
      ]),
    ]),
    pieceRow(
      split.pieces,
      fresh,
      [],
      `${split.word} in ${split.pieces.length} pieces`
    ),
  ]);
}

function trainerPanel(
  step: TrainerStep,
  index: number,
  total: number,
  selected: boolean
): Element {
  const maximum = step.pairs.reduce(
    (largest, pair) => Math.max(largest, pair.count),
    0
  );

  return element(
    "section",
    {
      className: ["bpe-train__panel"],
      "data-bpe-train-panel": "true",
      "data-step-id": step.id,
      "data-step-index": String(index),
      hidden: selected ? undefined : true,
    },
    [
      element("div", { className: ["bpe-train__panel-head"] }, [
        element("div", { className: ["bpe-train__panel-title"] }, [
          line(
            "tok-lab__eyebrow",
            step.rule ? `Merge ${index} of ${total - 1}` : "Starting point"
          ),
          element("h3", { className: ["bpe-train__headline"] }, [
            text(step.headline),
          ]),
        ]),
        ...(step.rule ? [ruleChip(step.rule, ["bpe-rule--applied"])] : []),
      ]),
      line("bpe-train__detail", step.detail),
      element("div", { className: ["bpe-train__grid"] }, [
        element("div", { className: ["bpe-train__column"] }, [
          line("tok-lab__control-label", "Corpus, as it stands now"),
          element(
            "ol",
            { className: ["bpe-train__splits"] },
            step.splits.map((split) => splitRow(split, step.fresh))
          ),
        ]),
        element("div", { className: ["bpe-train__column"] }, [
          line("tok-lab__control-label", step.pairsLabel),
          element(
            "ol",
            { className: ["bpe-train__pairs"] },
            step.pairs.map((pair) => pairBar(pair, maximum))
          ),
          line("bpe-train__verdict", step.verdict),
        ]),
      ]),
      element(
        "dl",
        { className: ["bpe-train__stats"] },
        step.stats.map((stat) => factRow(stat.term, stat.value))
      ),
    ]
  );
}

function railButton(
  step: TrainerStep,
  index: number,
  selected: boolean
): Element {
  const name = step.rule ? `Merge ${index}` : "Start";
  return element("li", { className: ["bpe-train__rail-item"] }, [
    element(
      "button",
      {
        type: "button",
        className: ["bpe-train__rail-button"],
        "data-bpe-train-step": String(index),
        "data-state": index === 0 ? "active" : "ahead",
        "aria-pressed": selected ? "true" : "false",
      },
      [
        element("span", { className: ["bpe-train__rail-dot"], "aria-hidden": "true" }, []),
        element("span", { className: ["bpe-train__rail-name"] }, [text(name)]),
        element("span", { className: ["bpe-train__rail-rule"] }, [
          text(step.rule ? step.rule.result : "characters"),
        ]),
      ]
    ),
  ]);
}

function navButton(direction: "prev" | "next", label: string): Element {
  return element(
    "button",
    {
      type: "button",
      className: ["bpe-train__nav"],
      "data-bpe-train-nav": direction,
      "data-direction": direction,
      disabled: direction === "prev" ? true : undefined,
    },
    [text(label)]
  );
}

function trainerFromSource(source: string): Element | null {
  const record = parseJson(source);
  if (!record) return null;

  const label = boundedText(record.label, 48) ?? "Interactive trainer";
  const title = boundedText(record.title, 90);
  const instruction = boundedText(record.instruction, 340);
  const note = boundedText(record.note, 480);

  const steps = Array.isArray(record.steps)
    ? record.steps
        .map(trainerStepValue)
        .filter((step): step is TrainerStep => Boolean(step))
        .slice(0, 9)
    : [];

  if (!title || !instruction || !note || steps.length < 3) return null;

  // The first step is the untouched corpus; every later step applies one merge.
  if (steps[0].rule !== null) return null;
  if (steps.slice(1).some((step) => step.rule === null)) return null;

  return element(
    "section",
    {
      className: ["tok-lab", "bpe-train"],
      "data-bpe-trainer": "true",
      "data-active-step": "0",
      "data-step-count": String(steps.length),
      "aria-label": title,
    },
    [
      labHeader(label, title, instruction),
      element("div", { className: ["bpe-train__controls"] }, [
        element(
          "ol",
          { className: ["bpe-train__rail"], "aria-label": "Training steps" },
          steps.map((step, index) => railButton(step, index, index === 0))
        ),
        element("div", { className: ["bpe-train__nav-row"] }, [
          navButton("prev", "Back"),
          navButton("next", "Run the next merge"),
        ]),
      ]),
      element(
        "div",
        { className: ["bpe-train__panels"] },
        steps.map((step, index) =>
          trainerPanel(step, index, steps.length, index === 0)
        )
      ),
      statusLine(`Starting point. ${steps[0].headline}.`),
      line("tok-lab__note", note),
    ]
  );
}

/* --------------------------------------------------------- 2. bpe encoder */

type TraceRow = {
  rank: number;
  fired: boolean;
  pieces: string[];
  note?: string;
};

type EncoderWord = {
  id: string;
  literal: string;
  title: string;
  spoken: string;
  seen: string;
  start: string[];
  trace: TraceRow[];
  result: string[];
  lost: string[];
  verdict: string;
  lesson: string;
};

type EncoderRule = {
  rank: number;
  left: string;
  right: string;
  result: string;
};

function encoderRuleValue(value: unknown): EncoderRule | null {
  const record = recordValue(value);
  if (!record) return null;

  const rank = countValue(record.rank, 999);
  const left = rawText(record.left, 24);
  const right = rawText(record.right, 24);
  const result = rawText(record.result, 40);

  if (rank === null || rank < 1 || !left || !right || !result) return null;
  return { rank, left, right, result };
}

function traceRowValue(value: unknown): TraceRow | null {
  const record = recordValue(value);
  if (!record) return null;

  const rank = countValue(record.rank, 999);
  if (rank === null || rank < 1) return null;

  const fired = record.fired === true;
  const pieces = rawList(record.pieces, 40, 16);
  if (fired && pieces.length === 0) return null;

  return {
    rank,
    fired,
    pieces,
    note: optionalText(record.note, 200),
  };
}

function encoderWordValue(value: unknown): EncoderWord | null {
  const record = recordValue(value);
  if (!record) return null;

  const id = safeId(record.id);
  const literal = rawText(record.literal, 40);
  const title = boundedText(record.title, 60);
  const spoken = boundedText(record.spoken, 110);
  const seen = boundedText(record.seen, 60);
  const verdict = boundedText(record.verdict, 90);
  const lesson = boundedText(record.lesson, 480);
  const start = rawList(record.start, 40, 16);
  const result = rawList(record.result, 40, 16);
  const trace = Array.isArray(record.trace)
    ? record.trace
        .map(traceRowValue)
        .filter((row): row is TraceRow => Boolean(row))
        .slice(0, 12)
    : [];

  if (
    !id ||
    !literal ||
    !title ||
    !spoken ||
    !seen ||
    !verdict ||
    !lesson ||
    start.length === 0 ||
    result.length === 0 ||
    trace.length === 0
  ) {
    return null;
  }

  return {
    id,
    literal,
    title,
    spoken,
    seen,
    start,
    trace,
    result,
    lost: rawList(record.lost, 40, 6),
    verdict,
    lesson,
  };
}

function traceRow(row: TraceRow, word: EncoderWord): Element {
  return element(
    "li",
    { className: ["bpe-run__row"], "data-fired": row.fired ? "true" : "false" },
    [
      element("span", { className: ["bpe-run__rank"] }, [
        text(`Rule ${row.rank}`),
      ]),
      element("div", { className: ["bpe-run__outcome"] }, [
        element("p", { className: ["bpe-run__verdict"] }, [
          text(row.fired ? "applies" : "no match"),
        ]),
        ...(row.note ? [line("bpe-run__note", row.note)] : []),
      ]),
      row.fired
        ? pieceRow(
            row.pieces,
            undefined,
            word.lost,
            `after rule ${row.rank}, ${row.pieces.length} pieces`
          )
        : element("p", { className: ["bpe-run__unchanged"] }, [
            text("nothing to merge, the split is unchanged"),
          ]),
    ]
  );
}

function encoderPanel(
  word: EncoderWord,
  index: number,
  total: number,
  selected: boolean
): Element {
  return element(
    "section",
    {
      className: ["bpe-run__panel"],
      "data-bpe-run-panel": "true",
      "data-word-id": word.id,
      hidden: selected ? undefined : true,
    },
    [
      element("div", { className: ["bpe-run__panel-head"] }, [
        element("div", {}, [
          line("tok-lab__eyebrow", `Input ${index + 1} of ${total}`),
          element("h3", { className: ["bpe-run__spoken"] }, [text(word.spoken)]),
        ]),
        element("p", { className: ["bpe-run__seen"] }, [text(word.seen)]),
      ]),
      element("div", { className: ["bpe-run__start"] }, [
        line("tok-lab__control-label", "Split into single symbols to begin"),
        pieceRow(
          word.start,
          undefined,
          word.lost,
          `starting split, ${word.start.length} symbols`
        ),
      ]),
      element("ol", { className: ["bpe-run__trace"] }, [
        ...word.trace.map((row) => traceRow(row, word)),
      ]),
      element("div", { className: ["bpe-run__result"] }, [
        element("div", { className: ["bpe-run__result-head"] }, [
          line("tok-lab__control-label", "Final token sequence"),
          element("p", { className: ["bpe-run__count"] }, [
            element("strong", {}, [text(String(word.result.length))]),
            text(word.result.length === 1 ? " token" : " tokens"),
          ]),
        ]),
        pieceRow(
          word.result,
          undefined,
          word.lost,
          `final split, ${word.result.length} tokens`
        ),
        line("bpe-run__lesson", word.lesson),
      ]),
    ]
  );
}

function encoderFromSource(source: string): Element | null {
  const record = parseJson(source);
  if (!record) return null;

  const label = boundedText(record.label, 48) ?? "Interactive trace";
  const title = boundedText(record.title, 90);
  const instruction = boundedText(record.instruction, 340);
  const note = boundedText(record.note, 480);
  const rulesLabel =
    boundedText(record.rulesLabel, 90) ?? "The merge table, in rank order";

  const rules = Array.isArray(record.rules)
    ? record.rules
        .map(encoderRuleValue)
        .filter((rule): rule is EncoderRule => Boolean(rule))
        .slice(0, 12)
    : [];
  const words = Array.isArray(record.words)
    ? record.words
        .map(encoderWordValue)
        .filter((word): word is EncoderWord => Boolean(word))
        .slice(0, 6)
    : [];

  if (!title || !instruction || !note || rules.length === 0 || words.length < 3) {
    return null;
  }

  const first = words[0];

  return element(
    "section",
    {
      className: ["tok-lab", "bpe-run"],
      "data-bpe-encoder": "true",
      "data-active-word": first.id,
      "aria-label": title,
    },
    [
      labHeader(label, title, instruction),
      element("aside", { className: ["bpe-run__rules"] }, [
        line("tok-lab__control-label", rulesLabel),
        element(
          "ol",
          { className: ["bpe-run__rule-list"] },
          rules.map((rule) =>
            element("li", { className: ["bpe-run__rule-item"] }, [
              element("span", { className: ["bpe-run__rule-rank"] }, [
                text(String(rule.rank)),
              ]),
              ruleChip(rule),
            ])
          )
        ),
      ]),
      element("div", { className: ["bpe-run__controls"] }, [
        line("tok-lab__control-label", "Choose a word to run through the table"),
        element(
          "div",
          { className: ["bpe-run__choices"], role: "group" },
          words.map((word, index) =>
            element(
              "button",
              {
                type: "button",
                className: ["bpe-run__choice"],
                "data-bpe-run-word": word.id,
                "aria-pressed": index === 0 ? "true" : "false",
                "aria-label": word.spoken,
              },
              [
                element("code", { className: ["bpe-run__choice-literal"] }, [
                  text(word.literal),
                ]),
                element("span", { className: ["bpe-run__choice-title"] }, [
                  text(word.title),
                ]),
              ]
            )
          )
        ),
      ]),
      element(
        "div",
        { className: ["bpe-run__panels"] },
        words.map((word, index) =>
          encoderPanel(word, index, words.length, index === 0)
        )
      ),
      statusLine(`${first.spoken}. ${first.verdict}.`),
      line("tok-lab__note", note),
    ]
  );
}

/* ----------------------------------------------------------- 3. bpe bytes */

type ByteChar = {
  glyph: string;
  shown?: string;
  code: string;
  bytes: string[];
  symbols: string[];
};

type ByteSample = {
  id: string;
  literal: string;
  title: string;
  spoken: string;
  chars: ByteChar[];
  merged: string;
  verdict: string;
  cost: string;
};

function byteCharValue(value: unknown): ByteChar | null {
  const record = recordValue(value);
  if (!record) return null;

  const glyph = rawText(record.glyph, 8);
  const code = boundedText(record.code, 24);
  const bytes = rawList(record.bytes, 4, 4);
  const symbols = rawList(record.symbols, 4, 4);

  if (!glyph || !code || bytes.length === 0) return null;
  if (symbols.length !== bytes.length) return null;

  return {
    glyph,
    shown: optionalText(record.shown, 16),
    code,
    bytes,
    symbols,
  };
}

function byteSampleValue(value: unknown): ByteSample | null {
  const record = recordValue(value);
  if (!record) return null;

  const id = safeId(record.id);
  const literal = rawText(record.literal, 24);
  const title = boundedText(record.title, 60);
  const spoken = boundedText(record.spoken, 110);
  const merged = rawText(record.merged, 64);
  const verdict = boundedText(record.verdict, 110);
  const cost = boundedText(record.cost, 480);
  const chars = Array.isArray(record.chars)
    ? record.chars
        .map(byteCharValue)
        .filter((char): char is ByteChar => Boolean(char))
        .slice(0, 8)
    : [];

  if (
    !id ||
    !literal ||
    !title ||
    !spoken ||
    !merged ||
    !verdict ||
    !cost ||
    chars.length === 0
  ) {
    return null;
  }

  return { id, literal, title, spoken, chars, merged, verdict, cost };
}

/** One character, drawn as a column whose width tracks how many bytes it costs. */
function byteColumn(char: ByteChar): Element {
  return element(
    "div",
    {
      className: ["bpe-bytes__char"],
      "data-width": String(char.bytes.length),
      style: `--byte-span: ${char.bytes.length}`,
    },
    [
      element("p", { className: ["bpe-bytes__glyph"] }, [
        element("code", {}, [text(char.shown ?? char.glyph)]),
      ]),
      element("p", { className: ["bpe-bytes__code"] }, [text(char.code)]),
      element(
        "ol",
        {
          className: ["bpe-bytes__octets"],
          "aria-label": `${char.code} in ${char.bytes.length} bytes`,
        },
        char.bytes.map((octet, index) =>
          element("li", { className: ["bpe-bytes__octet"] }, [
            element("code", {}, [text(octet)]),
            element("span", { className: ["bpe-bytes__symbol"] }, [
              text(char.symbols[index]),
            ]),
          ])
        )
      ),
    ]
  );
}

function bytesPanel(
  sample: ByteSample,
  index: number,
  total: number,
  selected: boolean
): Element {
  const octets = sample.chars.reduce(
    (running, char) => running + char.bytes.length,
    0
  );

  return element(
    "section",
    {
      className: ["bpe-bytes__panel"],
      "data-bpe-bytes-panel": "true",
      "data-sample-id": sample.id,
      hidden: selected ? undefined : true,
    },
    [
      element("div", { className: ["bpe-bytes__panel-head"] }, [
        element("div", {}, [
          line("tok-lab__eyebrow", `Input ${index + 1} of ${total}`),
          element("h3", { className: ["bpe-bytes__verdict"] }, [
            text(sample.verdict),
          ]),
          line("bpe-bytes__spoken", sample.spoken),
        ]),
        element("p", { className: ["bpe-bytes__tally"] }, [
          element("strong", {}, [text(String(sample.chars.length))]),
          text(sample.chars.length === 1 ? " character, " : " characters, "),
          element("strong", {}, [text(String(octets))]),
          text(octets === 1 ? " byte" : " bytes"),
        ]),
      ]),
      element("div", { className: ["bpe-bytes__strip"] }, [
        element("div", { className: ["bpe-bytes__legend"] }, [
          element("span", {}, [text("character")]),
          element("span", {}, [text("code point")]),
          element("span", {}, [text("bytes and symbols")]),
        ]),
        element(
          "div",
          { className: ["bpe-bytes__chars"] },
          sample.chars.map(byteColumn)
        ),
      ]),
      element("div", { className: ["bpe-bytes__merged"] }, [
        line("tok-lab__control-label", "What the merge table actually sees"),
        element("code", { className: ["bpe-bytes__merged-value"] }, [
          text(sample.merged),
        ]),
      ]),
      line("bpe-bytes__cost", sample.cost),
    ]
  );
}

function bytesFromSource(source: string): Element | null {
  const record = parseJson(source);
  if (!record) return null;

  const label = boundedText(record.label, 48) ?? "Interactive breakdown";
  const title = boundedText(record.title, 90);
  const instruction = boundedText(record.instruction, 340);
  const note = boundedText(record.note, 480);
  const samples = Array.isArray(record.samples)
    ? record.samples
        .map(byteSampleValue)
        .filter((sample): sample is ByteSample => Boolean(sample))
        .slice(0, 6)
    : [];

  if (!title || !instruction || !note || samples.length < 3) return null;

  const first = samples[0];

  return element(
    "section",
    {
      className: ["tok-lab", "bpe-bytes"],
      "data-bpe-bytes": "true",
      "data-active-sample": first.id,
      "aria-label": title,
    },
    [
      labHeader(label, title, instruction),
      element("div", { className: ["bpe-bytes__controls"] }, [
        line("tok-lab__control-label", "Choose something to take apart"),
        element(
          "div",
          { className: ["bpe-bytes__choices"], role: "group" },
          samples.map((sample, index) =>
            element(
              "button",
              {
                type: "button",
                className: ["bpe-bytes__choice"],
                "data-bpe-bytes-sample": sample.id,
                "aria-pressed": index === 0 ? "true" : "false",
                "aria-label": sample.spoken,
              },
              [
                element("code", { className: ["bpe-bytes__choice-literal"] }, [
                  text(sample.literal),
                ]),
                element("span", { className: ["bpe-bytes__choice-title"] }, [
                  text(sample.title),
                ]),
              ]
            )
          )
        ),
      ]),
      element(
        "div",
        { className: ["bpe-bytes__panels"] },
        samples.map((sample, index) =>
          bytesPanel(sample, index, samples.length, index === 0)
        )
      ),
      statusLine(`${first.spoken}. ${first.verdict}.`),
      line("tok-lab__note", note),
    ]
  );
}

/* ---------------------------------------------------------------- plugin */

const BUILDERS: Record<string, (source: string) => Element | null> = {
  "language-bpe-trainer": trainerFromSource,
  "language-bpe-encoder": encoderFromSource,
  "language-bpe-bytes": bytesFromSource,
};

/** Render the three Byte Pair Encoding fences as semantic, printable HTML. */
export function rehypeBpeLabs() {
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
