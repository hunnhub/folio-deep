import type { Element, ElementContent } from "hast";
import { element, text } from "../hast";
import { Reader, parseJson } from "../visual-kit/read";
import { stemHash } from "../../question-ids";

/**
 * An exam-style question, written the way the CLF-C02 exam writes them: a
 * short scenario, then either one answer out of four (multiple choice) or two
 * or three answers out of five or more (multiple response, "Select TWO").
 * Every option carries its reason, because the skill this guide trains is
 * elimination: knowing why each wrong answer is wrong.
 *
 * `cues` are the trigger words in the stem that point at the answer. They
 * light up once the reader has answered, so the stem itself teaches how to
 * read the next question.
 *
 * The rules match the real exam on purpose, and the block throws when they
 * are broken: one correct answer means exactly four options; two or three
 * correct answers mean five or six options.
 */

const TASKS: Record<string, number> = { "1": 4, "2": 4, "3": 8, "4": 3 };
const LETTERS = ["A", "B", "C", "D", "E", "F"];
const COUNT_WORDS = ["", "ONE", "TWO", "THREE"];

export type QuestionOption = { text: string; correct: boolean; why: string };

export type QuestionSpec = {
  /** The exam guide task statement; leave it out for a question about the exam itself. */
  task?: string;
  stem: string;
  options: QuestionOption[];
  cues: string[];
  rule?: string;
  choose: number;
};

/** Parse and validate one fence. Also used to serve the question for review. */
export function parseQuestion(source: string): QuestionSpec {
  const reader = new Reader();
  const root = reader.object(parseJson(source), "block", [
    "task",
    "stem",
    "options",
    "cues",
    "rule",
  ]);
  if (!root) {
    reader.done();
    throw new Error("unreachable");
  }

  const task = reader.text(root, "task", "block", { max: 3, optional: true });
  const match = /^([1-4])\.([1-8])$/.exec(task ?? "");
  if (task && (!match || Number(match[2]) > TASKS[match[1]])) {
    reader.fail(
      "block.task",
      "must be a task statement from the exam guide: 1.1-1.4, 2.1-2.4, 3.1-3.8 or 4.1-4.3"
    );
  }

  const stem = reader.text(root, "stem", "block", { max: 520 });
  const options: QuestionOption[] = reader
    .array(root, "options", "block", { min: 4, max: 6 })
    .map((value, i) => {
      const at = `block.options[${i}]`;
      const option = reader.object(value, at, ["text", "correct", "why"]);
      if (!option) return { text: "", correct: false, why: "" };
      return {
        text: reader.text(option, "text", at, { max: 200 }),
        correct: reader.boolean(option, "correct", at),
        why: reader.text(option, "why", at, { max: 320 }),
      };
    });

  const texts = options.map((option) => option.text.toLowerCase());
  if (new Set(texts).size !== texts.length) {
    reader.fail("block.options", "two options have the same text");
  }

  const choose = options.filter((option) => option.correct).length;
  if (choose === 0) {
    reader.fail("block.options", "mark the correct option with \"correct\": true");
  } else if (choose === 1 && options.length !== 4) {
    reader.fail(
      "block.options",
      `a single-answer question has exactly 4 options, like the exam (found ${options.length})`
    );
  } else if (choose > 1 && options.length < 5) {
    reader.fail(
      "block.options",
      `a "Select ${COUNT_WORDS[choose] ?? choose}" question needs 5 or more options, like the exam`
    );
  } else if (choose > 3) {
    reader.fail("block.options", "at most 3 options can be correct");
  }

  const cues = reader
    .array(root, "cues", "block", { min: 1, max: 4, optional: true })
    .map((cue, i) => reader.checkText(cue, `block.cues[${i}]`, { max: 80 }) ?? "");
  for (const [i, cue] of cues.entries()) {
    if (cue && !stem.toLowerCase().includes(cue.toLowerCase())) {
      reader.fail(`block.cues[${i}]`, `"${cue}" does not appear in the stem`);
    }
  }

  const rule = reader.text(root, "rule", "block", { optional: true, max: 220 });

  reader.done();
  return { task, stem, options, cues, rule, choose };
}

/** The stem as text with each cue wrapped in a mark the CSS lights up later. */
function stemContent(stem: string, cues: string[]): ElementContent[] {
  const lower = stem.toLowerCase();
  const spans: Array<[number, number]> = [];
  for (const cue of cues) {
    const start = lower.indexOf(cue.toLowerCase());
    if (start < 0) continue;
    const end = start + cue.length;
    if (spans.some(([s, e]) => start < e && end > s)) continue;
    spans.push([start, end]);
  }
  spans.sort((a, b) => a[0] - b[0]);

  const out: ElementContent[] = [];
  let at = 0;
  for (const [start, end] of spans) {
    if (start > at) out.push(text(stem.slice(at, start)));
    out.push(
      element("mark", { className: ["ck-q__cue"] }, [text(stem.slice(start, end))])
    );
    at = end;
  }
  if (at < stem.length) out.push(text(stem.slice(at)));
  return out;
}

export function examQuestion(source: string, index: number): Element {
  const spec = parseQuestion(source);
  const id = `ck-q-${index}`;
  const multi = spec.choose > 1;
  const head = element("p", { className: ["ck-q__head"] }, [
    element("span", { className: ["ck-q__kind"] }, [
      text(spec.task ? "Exam-style question" : "Quick check"),
    ]),
    ...(spec.task
      ? [
          element("span", { className: ["ck-q__task"] }, [
            text(`Domain ${spec.task.charAt(0)} · Task ${spec.task}`),
          ]),
        ]
      : []),
  ]);

  const stem = element(
    "p",
    { className: ["ck-q__stem"], id: `${id}-stem` },
    stemContent(spec.stem, spec.cues)
  );

  const items = spec.options.map((option, i) =>
    element("li", { className: ["ck-q__item"] }, [
      element(
        "button",
        {
          type: "button",
          className: ["ck-q__option"],
          "data-ck-option": String(i),
          "data-ck-correct": option.correct ? "true" : "false",
          "aria-pressed": "false",
          "aria-describedby": `${id}-why-${i}`,
        },
        [
          element("span", { className: ["ck-q__letter"], "aria-hidden": "true" }, [
            text(LETTERS[i]),
          ]),
          element("span", { className: ["ck-q__text"] }, [
            element("span", { className: ["ck-sr"] }, [text(`${LETTERS[i]}. `)]),
            text(option.text),
          ]),
          element("span", { className: ["ck-q__mark"], "aria-hidden": "true" }, []),
        ]
      ),
      element(
        "p",
        { className: ["ck-q__why"], id: `${id}-why-${i}` },
        [
          element("span", { className: ["ck-q__verdict"] }, [
            text(option.correct ? "Correct. " : "Wrong. "),
          ]),
          text(option.why),
        ]
      ),
    ])
  );

  const children: ElementContent[] = [head, stem];
  if (multi) {
    children.push(
      element("p", { className: ["ck-q__choose"] }, [
        text(`(Select ${COUNT_WORDS[spec.choose]}.)`),
      ])
    );
  }
  children.push(
    element(
      "ol",
      {
        className: ["ck-q__options"],
        role: "list",
        "aria-labelledby": `${id}-stem`,
      },
      items
    )
  );

  const actions: ElementContent[] = [];
  if (multi) {
    actions.push(
      element(
        "button",
        {
          type: "button",
          className: ["ck-q__check"],
          "data-ck-check": "",
          disabled: true,
        },
        [text(`Select ${COUNT_WORDS[spec.choose].toLowerCase()}`)]
      )
    );
  }
  actions.push(
    element("p", { className: ["ck-q__status"], role: "status", "aria-live": "polite" }, [])
  );
  children.push(element("div", { className: ["ck-q__actions"] }, actions));

  const after: ElementContent[] = [];
  if (spec.cues.length > 0) {
    after.push(
      element("p", { className: ["ck-q__cues"] }, [
        element("span", { className: ["ck-q__after-label"] }, [text("Trigger words")]),
        ...spec.cues.map((cue) =>
          element("span", { className: ["ck-q__chip"] }, [text(cue)])
        ),
      ])
    );
  }
  if (spec.rule) {
    after.push(
      element("p", { className: ["ck-q__rule"] }, [
        element("span", { className: ["ck-q__after-label"] }, [text("The rule")]),
        text(spec.rule),
      ])
    );
  }
  after.push(
    element(
      "button",
      { type: "button", className: ["ck-q__retry"], "data-ck-retry": "" },
      [text("Try it again")]
    )
  );
  children.push(element("div", { className: ["ck-q__after"] }, after));

  return element(
    "section",
    {
      className: ["ck", "ck-q"],
      id,
      "data-ck": "exam-question",
      // With the lesson's slug, this names the question in the mistake bank.
      "data-ck-qid": stemHash(spec.stem),
      "data-ck-choose": String(spec.choose),
      "data-ck-state": "open",
      "aria-label": spec.task ? `Exam-style question, task ${spec.task}` : "Quick check",
    },
    children
  );
}
