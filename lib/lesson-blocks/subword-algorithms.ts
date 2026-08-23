import { visit } from "unist-util-visit";
import type { Element, Root as HastRoot } from "hast";
import { element, fenceSource, stringValue, text } from "./hast";

/**
 * Teaching blocks for the WordPiece and Unigram lesson.
 *
 * Same contract as the rest of the Tokenizers section: the server renders every
 * panel as real HTML, so the lesson reads with JavaScript off and prints in
 * full. `components/subword-algorithm-labs.tsx` only decides what is visible.
 *
 * - tokenizer-showdown     one word, segmented by all three algorithms
 * - merge-scoring          the same candidate pairs, ranked two different ways
 * - segmentation-search    the segmentations Unigram considered, and their odds
 *
 * Styling lives in `app/learn/subword-algorithms.css`, which builds on the
 * shared `.tok-lab` shell defined in `app/learn/tokenizer-anatomy.css`.
 */

/* ------------------------------------------------------------------ shared */

/**
 * Three algorithms, three fixed hues, used identically in all three labs so a
 * colour always names the same thing. Nothing else in these labs is tinted,
 * except a piece that destroys information, which is always rust.
 */
type Family = "bpe" | "wordpiece" | "unigram";

const FAMILIES: Family[] = ["bpe", "wordpiece", "unigram"];

function recordValue(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function boundedText(value: unknown, maximum: number): string | null {
  const copy = stringValue(value);
  return copy && copy.length <= maximum ? copy : null;
}

/** Whitespace stand-ins are data here, so only the length is bounded. */
function rawText(value: unknown, maximum: number): string | null {
  if (typeof value !== "string" || value.length === 0) return null;
  return value.length <= maximum ? value : null;
}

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

function familyValue(value: unknown): Family | null {
  return FAMILIES.includes(value as Family) ? (value as Family) : null;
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

/** A token tile. `lost` marks a piece that stands for destroyed information. */
function pieceTile(label: string, lost: boolean, index: number): Element {
  return element(
    "li",
    {
      className: ["tok-piece", "sub-piece"],
      "data-lost": lost ? "true" : "false",
      style: `--piece-order: ${Math.min(index, 18)}`,
    },
    [element("code", { className: ["tok-piece__label"] }, [text(label)])]
  );
}

function pieceRow(pieces: string[], lost: string[], label: string): Element {
  return element(
    "ol",
    { className: ["sub-pieces"], "aria-label": label },
    pieces.map((piece, index) => pieceTile(piece, lost.includes(piece), index))
  );
}

function choiceButton(
  attribute: string,
  id: string,
  literal: string,
  caption: string,
  spoken: string,
  selected: boolean
): Element {
  return element(
    "button",
    {
      type: "button",
      className: ["sub-choice"],
      [attribute]: id,
      "aria-pressed": selected ? "true" : "false",
      "aria-label": spoken,
    },
    [
      element("code", { className: ["sub-choice__literal"] }, [text(literal)]),
      element("span", { className: ["sub-choice__caption"] }, [text(caption)]),
    ]
  );
}

/* -------------------------------------------------------- 1. the showdown */

type ShowdownResult = {
  family: Family;
  name: string;
  pieces: string[];
  lost: string[];
  reason: string;
};

type ShowdownWord = {
  id: string;
  literal: string;
  title: string;
  spoken: string;
  seen: string;
  takeaway: string;
  results: ShowdownResult[];
};

function showdownResultValue(
  value: unknown,
  expected: Family
): ShowdownResult | null {
  const record = recordValue(value);
  if (!record || familyValue(record.family) !== expected) return null;

  const name = boundedText(record.name, 24);
  const reason = boundedText(record.reason, 340);
  const pieces = rawList(record.pieces, 40, 14);

  if (!name || !reason || pieces.length === 0) return null;
  return {
    family: expected,
    name,
    pieces,
    lost: rawList(record.lost, 40, 4),
    reason,
  };
}

function showdownWordValue(value: unknown): ShowdownWord | null {
  const record = recordValue(value);
  if (!record) return null;

  const id = safeId(record.id);
  const literal = rawText(record.literal, 40);
  const title = boundedText(record.title, 60);
  const spoken = boundedText(record.spoken, 110);
  const seen = boundedText(record.seen, 40);
  const takeaway = boundedText(record.takeaway, 480);

  // The three algorithms always appear in the same order, so a reader can
  // compare one column against the next without re-reading the labels.
  const raw: unknown[] = Array.isArray(record.results) ? record.results : [];
  if (raw.length !== FAMILIES.length) return null;
  const results = FAMILIES.map((family, index) =>
    showdownResultValue(raw[index], family)
  );

  if (
    !id ||
    !literal ||
    !title ||
    !spoken ||
    !seen ||
    !takeaway ||
    results.some((result) => !result)
  ) {
    return null;
  }

  return {
    id,
    literal,
    title,
    spoken,
    seen,
    takeaway,
    results: results as ShowdownResult[],
  };
}

function resultCard(result: ShowdownResult): Element {
  return element(
    "article",
    { className: ["sub-show__card"], "data-family": result.family },
    [
      element("div", { className: ["sub-show__card-head"] }, [
        line("sub-show__card-name", result.name),
        element("p", { className: ["sub-show__card-count"] }, [
          element("strong", {}, [text(String(result.pieces.length))]),
          text(result.pieces.length === 1 ? " token" : " tokens"),
        ]),
      ]),
      pieceRow(
        result.pieces,
        result.lost,
        `${result.name}, ${result.pieces.length} tokens`
      ),
      line("sub-show__card-reason", result.reason),
    ]
  );
}

function showdownPanel(
  word: ShowdownWord,
  index: number,
  total: number,
  selected: boolean
): Element {
  return element(
    "section",
    {
      className: ["sub-show__panel"],
      "data-showdown-panel": "true",
      "data-word-id": word.id,
      hidden: selected ? undefined : true,
    },
    [
      element("div", { className: ["sub-show__panel-head"] }, [
        element("div", {}, [
          line("tok-lab__eyebrow", `Word ${index + 1} of ${total}`),
          element("h3", { className: ["sub-show__spoken"] }, [
            text(word.spoken),
          ]),
        ]),
        element("p", { className: ["sub-show__seen"] }, [text(word.seen)]),
      ]),
      element(
        "div",
        { className: ["sub-show__cards"] },
        word.results.map(resultCard)
      ),
      element("p", { className: ["sub-show__takeaway"] }, [
        element("strong", {}, [text("What this shows: ")]),
        text(word.takeaway),
      ]),
    ]
  );
}

function showdownFromSource(source: string): Element | null {
  const record = parseJson(source);
  if (!record) return null;

  const label = boundedText(record.label, 48) ?? "Interactive comparison";
  const title = boundedText(record.title, 90);
  const instruction = boundedText(record.instruction, 340);
  const note = boundedText(record.note, 520);
  const words = Array.isArray(record.words)
    ? record.words
        .map(showdownWordValue)
        .filter((word): word is ShowdownWord => Boolean(word))
        .slice(0, 6)
    : [];

  if (!title || !instruction || !note || words.length < 3) return null;

  const first = words[0];
  const counts = (word: ShowdownWord) =>
    word.results.map((result) => result.pieces.length).join(", ");

  return element(
    "section",
    {
      className: ["tok-lab", "sub-show"],
      "data-tokenizer-showdown": "true",
      "data-active-word": first.id,
      "aria-label": title,
    },
    [
      labHeader(label, title, instruction),
      element("div", { className: ["sub-show__controls"] }, [
        line("tok-lab__control-label", "Choose a word"),
        element(
          "div",
          { className: ["sub-choices"], role: "group" },
          words.map((word, index) =>
            choiceButton(
              "data-showdown-word",
              word.id,
              word.literal,
              word.title,
              word.spoken,
              index === 0
            )
          )
        ),
      ]),
      element(
        "div",
        { className: ["sub-show__panels"] },
        words.map((word, index) =>
          showdownPanel(word, index, words.length, index === 0)
        )
      ),
      statusLine(`${first.spoken}. Token counts: ${counts(first)}.`),
      line("tok-lab__note", note),
    ]
  );
}

/* ------------------------------------------------------- 2. merge scoring */

type ScoringRow = {
  pair: string;
  count: number;
  left: number;
  right: number;
  score: string;
  scoreShare: number;
  winner: boolean;
};

type ScoringView = {
  id: string;
  name: string;
  who: string;
  family: Family;
  headline: string;
  detail: string;
  verdict: string;
  rows: ScoringRow[];
};

function scoringRowValue(value: unknown): ScoringRow | null {
  const record = recordValue(value);
  if (!record) return null;

  const pair = boundedText(record.pair, 32);
  const count = countValue(record.count, 1_000_000);
  const left = countValue(record.left, 1_000_000);
  const right = countValue(record.right, 1_000_000);
  const score = boundedText(record.score, 16);
  const scoreShare = countValue(record.scoreShare, 100);

  if (
    !pair ||
    count === null ||
    left === null ||
    right === null ||
    !score ||
    scoreShare === null
  ) {
    return null;
  }

  return {
    pair,
    count,
    left,
    right,
    score,
    scoreShare,
    winner: record.winner === true,
  };
}

function scoringViewValue(value: unknown): ScoringView | null {
  const record = recordValue(value);
  if (!record) return null;

  const id = safeId(record.id);
  const name = boundedText(record.name, 48);
  const who = boundedText(record.who, 24);
  const family = familyValue(record.family);
  const headline = boundedText(record.headline, 90);
  const detail = boundedText(record.detail, 520);
  const verdict = boundedText(record.verdict, 340);
  const rows = Array.isArray(record.rows)
    ? record.rows
        .map(scoringRowValue)
        .filter((row): row is ScoringRow => Boolean(row))
        .slice(0, 10)
    : [];

  if (!id || !name || !who || !family || !headline || !detail || !verdict) {
    return null;
  }
  return rows.length > 0
    ? { id, name, who, family, headline, detail, verdict, rows }
    : null;
}

function scoringRow(row: ScoringRow, maxCount: number): Element {
  const countShare = maxCount > 0 ? Math.round((row.count / maxCount) * 100) : 0;
  return element(
    "li",
    {
      className: ["sub-score__row"],
      "data-winner": row.winner ? "true" : "false",
    },
    [
      element("code", { className: ["sub-score__pair"] }, [text(row.pair)]),
      element("div", { className: ["sub-score__metric"], "data-metric": "count" }, [
        element("span", { className: ["sub-score__value"] }, [
          text(String(row.count)),
        ]),
        element(
          "span",
          {
            className: ["sub-score__track"],
            style: `--bar: ${countShare}%`,
            "aria-hidden": "true",
          },
          [element("span", { className: ["sub-score__fill"] }, [])]
        ),
      ]),
      element("div", { className: ["sub-score__metric"], "data-metric": "score" }, [
        element("span", { className: ["sub-score__value"] }, [text(row.score)]),
        element(
          "span",
          {
            className: ["sub-score__track"],
            style: `--bar: ${row.scoreShare}%`,
            "aria-hidden": "true",
          },
          [element("span", { className: ["sub-score__fill"] }, [])]
        ),
      ]),
      element("p", { className: ["sub-score__math"] }, [
        text(`${row.count} / (${row.left} × ${row.right})`),
      ]),
    ]
  );
}

function scoringPanel(view: ScoringView, selected: boolean): Element {
  const maxCount = view.rows.reduce(
    (largest, row) => Math.max(largest, row.count),
    0
  );

  return element(
    "section",
    {
      className: ["sub-score__panel"],
      "data-scoring-panel": "true",
      "data-view-id": view.id,
      "data-family": view.family,
      hidden: selected ? undefined : true,
    },
    [
      element("div", { className: ["sub-score__panel-head"] }, [
        element("div", {}, [
          line("tok-lab__eyebrow", `${view.who} asks this question`),
          element("h3", { className: ["sub-score__headline"] }, [
            text(view.headline),
          ]),
        ]),
      ]),
      line("sub-score__detail", view.detail),
      element("div", { className: ["sub-score__legend"] }, [
        element("span", {}, [text("pair")]),
        element("span", {}, [text("times seen together")]),
        element("span", {}, [text("likelihood score")]),
        element("span", {}, [text("how the score is computed")]),
      ]),
      element(
        "ol",
        { className: ["sub-score__rows"] },
        view.rows.map((row) => scoringRow(row, maxCount))
      ),
      line("sub-score__verdict", view.verdict),
    ]
  );
}

function scoringFromSource(source: string): Element | null {
  const record = parseJson(source);
  if (!record) return null;

  const label = boundedText(record.label, 48) ?? "Interactive comparison";
  const title = boundedText(record.title, 90);
  const instruction = boundedText(record.instruction, 340);
  const note = boundedText(record.note, 520);
  const formula = boundedText(record.formula, 90);
  const views = Array.isArray(record.views)
    ? record.views
        .map(scoringViewValue)
        .filter((view): view is ScoringView => Boolean(view))
        .slice(0, 3)
    : [];

  if (!title || !instruction || !note || !formula || views.length < 2) {
    return null;
  }

  const first = views[0];

  return element(
    "section",
    {
      className: ["tok-lab", "sub-score"],
      "data-merge-scoring": "true",
      "data-active-view": first.id,
      "aria-label": title,
    },
    [
      labHeader(label, title, instruction),
      element("div", { className: ["sub-score__controls"] }, [
        line("tok-lab__control-label", "Rank the same candidates by"),
        element(
          "div",
          { className: ["sub-choices", "sub-choices--wide"], role: "group" },
          views.map((view, index) =>
            choiceButton(
              "data-scoring-view",
              view.id,
              view.who,
              view.name,
              `${view.who}: ${view.name}`,
              index === 0
            )
          )
        ),
        element("p", { className: ["sub-score__formula"] }, [
          element("code", {}, [text(formula)]),
        ]),
      ]),
      element(
        "div",
        { className: ["sub-score__panels"] },
        views.map((view, index) => scoringPanel(view, index === 0))
      ),
      statusLine(`${first.who}: ${first.name}. ${first.headline}.`),
      line("tok-lab__note", note),
    ]
  );
}

/* -------------------------------------------------- 3. segmentation search */

type Candidate = {
  pieces: string[];
  probability: string;
  relative: string;
  winner: boolean;
};

type SearchWord = {
  id: string;
  literal: string;
  title: string;
  spoken: string;
  total: number;
  verdict: string;
  lesson: string;
  candidates: Candidate[];
};

function candidateValue(value: unknown): Candidate | null {
  const record = recordValue(value);
  if (!record) return null;

  const pieces = rawList(record.pieces, 40, 16);
  const probability = boundedText(record.probability, 20);
  const relative = boundedText(record.relative, 60);

  if (pieces.length === 0 || !probability || !relative) return null;
  return { pieces, probability, relative, winner: record.winner === true };
}

function searchWordValue(value: unknown): SearchWord | null {
  const record = recordValue(value);
  if (!record) return null;

  const id = safeId(record.id);
  const literal = rawText(record.literal, 40);
  const title = boundedText(record.title, 60);
  const spoken = boundedText(record.spoken, 110);
  const total = countValue(record.total, 100_000);
  const verdict = boundedText(record.verdict, 110);
  const lesson = boundedText(record.lesson, 520);
  const candidates = Array.isArray(record.candidates)
    ? record.candidates
        .map(candidateValue)
        .filter((candidate): candidate is Candidate => Boolean(candidate))
        .slice(0, 6)
    : [];

  if (
    !id ||
    !literal ||
    !title ||
    !spoken ||
    total === null ||
    !verdict ||
    !lesson ||
    candidates.length === 0
  ) {
    return null;
  }

  return { id, literal, title, spoken, total, verdict, lesson, candidates };
}

function candidateRow(candidate: Candidate, index: number): Element {
  return element(
    "li",
    {
      className: ["sub-search__candidate"],
      "data-winner": candidate.winner ? "true" : "false",
    },
    [
      element("span", { className: ["sub-search__rank"] }, [
        text(candidate.winner ? "best" : `#${index + 1}`),
      ]),
      pieceRow(
        candidate.pieces,
        [],
        `candidate ${index + 1}, ${candidate.pieces.length} pieces`
      ),
      element("div", { className: ["sub-search__odds"] }, [
        element("code", { className: ["sub-search__probability"] }, [
          text(candidate.probability),
        ]),
        line("sub-search__relative", candidate.relative),
      ]),
    ]
  );
}

function searchPanel(
  word: SearchWord,
  index: number,
  total: number,
  selected: boolean
): Element {
  const hidden = word.total - word.candidates.length;

  return element(
    "section",
    {
      className: ["sub-search__panel"],
      "data-search-panel": "true",
      "data-word-id": word.id,
      hidden: selected ? undefined : true,
    },
    [
      element("div", { className: ["sub-search__panel-head"] }, [
        element("div", {}, [
          line("tok-lab__eyebrow", `Word ${index + 1} of ${total}`),
          element("h3", { className: ["sub-search__verdict"] }, [
            text(word.verdict),
          ]),
          line("sub-search__spoken", word.spoken),
        ]),
        element("p", { className: ["sub-search__total"] }, [
          element("strong", {}, [text(String(word.total))]),
          text(word.total === 1 ? " legal segmentation" : " legal segmentations"),
        ]),
      ]),
      element(
        "ol",
        { className: ["sub-search__candidates"] },
        word.candidates.map(candidateRow)
      ),
      ...(hidden > 0
        ? [
            line(
              "sub-search__more",
              hidden === 1
                ? "1 further segmentation is legal and less likely still."
                : `${hidden} further segmentations are legal and less likely still.`
            ),
          ]
        : []),
      line("sub-search__lesson", word.lesson),
    ]
  );
}

function searchFromSource(source: string): Element | null {
  const record = parseJson(source);
  if (!record) return null;

  const label = boundedText(record.label, 48) ?? "Interactive search";
  const title = boundedText(record.title, 90);
  const instruction = boundedText(record.instruction, 340);
  const note = boundedText(record.note, 520);
  const words = Array.isArray(record.words)
    ? record.words
        .map(searchWordValue)
        .filter((word): word is SearchWord => Boolean(word))
        .slice(0, 6)
    : [];

  if (!title || !instruction || !note || words.length < 3) return null;

  const first = words[0];

  return element(
    "section",
    {
      className: ["tok-lab", "sub-search"],
      "data-segmentation-search": "true",
      "data-active-word": first.id,
      "aria-label": title,
    },
    [
      labHeader(label, title, instruction),
      element("div", { className: ["sub-search__controls"] }, [
        line("tok-lab__control-label", "Choose a word to segment"),
        element(
          "div",
          { className: ["sub-choices"], role: "group" },
          words.map((word, index) =>
            choiceButton(
              "data-search-word",
              word.id,
              word.literal,
              word.title,
              word.spoken,
              index === 0
            )
          )
        ),
      ]),
      element(
        "div",
        { className: ["sub-search__panels"] },
        words.map((word, index) =>
          searchPanel(word, index, words.length, index === 0)
        )
      ),
      statusLine(`${first.spoken}. ${first.verdict}.`),
      line("tok-lab__note", note),
    ]
  );
}

/* ---------------------------------------------------------------- plugin */

const BUILDERS: Record<string, (source: string) => Element | null> = {
  "language-tokenizer-showdown": showdownFromSource,
  "language-merge-scoring": scoringFromSource,
  "language-segmentation-search": searchFromSource,
};

/** Render the three WordPiece and Unigram fences as semantic, printable HTML. */
export function rehypeSubwordAlgorithmLabs() {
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
