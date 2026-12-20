import type { Element, ElementContent } from "hast";
import { element, text } from "../hast";
import { javaBlock, shell } from "./chrome";
import { Reader, parseJson } from "./read";

/**
 * Predict the output: the interview trap format. A snippet, a few possible
 * outputs, then the real output and a one-line reason. Pick an answer and the
 * card grades it; without script the answer sits behind a plain disclosure.
 * Leave out `options` for a think-then-reveal card.
 */

type PredictSpec = {
  title?: string;
  code: string;
  question: string;
  options: string[];
  answer: number | null;
  output: string[];
  error?: string;
  why: string;
};

function parsePredict(source: string): PredictSpec {
  const reader = new Reader();
  const root = reader.object(parseJson(source), "block", [
    "title",
    "code",
    "question",
    "options",
    "answer",
    "output",
    "error",
    "why",
  ]);
  if (!root) {
    reader.done();
    throw new Error("unreachable");
  }
  const title = reader.text(root, "title", "block", { optional: true, max: 80 });
  const code = reader.code(root, "code", "block", { maxLines: 20 }) ?? "";
  const question = reader.text(root, "question", "block", { optional: true, max: 90 }) ?? "What does this print?";
  const options = reader
    .array(root, "options", "block", { min: 2, max: 5, optional: true })
    .map((option, i) => reader.checkText(option, `block.options[${i}]`, { max: 60 }) ?? "");
  if (new Set(options).size !== options.length) reader.fail("block.options", "two options are identical");
  const answer =
    options.length > 0
      ? reader.integer(root, "answer", "block", { min: 0, max: options.length - 1 }) ?? 0
      : null;
  if (options.length === 0 && root.answer !== undefined) {
    reader.fail("block.answer", "only makes sense with options");
  }
  const output = reader
    .array(root, "output", "block", { min: 0, max: 6, optional: true })
    .map((line, i) => reader.checkText(line, `block.output[${i}]`, { max: 72 }) ?? "");
  const error = reader.text(root, "error", "block", { optional: true, max: 140 });
  if (output.length === 0 && !error) {
    reader.fail("block", "give the real output (output) or the error it throws (error)");
  }
  const why = reader.text(root, "why", "block", { maxWords: 40 });
  reader.done();
  return { title, code, question, options, answer, output, error, why };
}

export function predictOutput(source: string, index: number): Element {
  const spec = parsePredict(source);
  const letters = "ABCDE";

  const consoleLines: ElementContent[] = spec.output.map((line) =>
    element("span", { className: ["vk-console__line"] }, [text(line)])
  );
  if (spec.error) {
    consoleLines.push(
      element("span", { className: ["vk-console__line", "vk-console__line--error"] }, [text(spec.error)])
    );
  }

  const body: ElementContent[] = [
    element("div", { className: ["vk-pr__code"] }, [javaBlock(spec.code)]),
    element("p", { className: ["vk-pr__question"] }, [text(spec.question)]),
  ];
  if (spec.options.length > 0) {
    body.push(
      element(
        "div",
        { className: ["vk-pr__options"] },
        spec.options.map((option, i) =>
          element(
            "button",
            {
              type: "button",
              className: ["vk-pr__option"],
              "data-vk-option": String(i),
              "aria-pressed": "false",
            },
            [
              element("span", { className: ["vk-pr__letter"] }, [text(letters[i])]),
              element("span", { className: ["vk-pr__text"] }, [text(option)]),
            ]
          )
        )
      )
    );
  }
  body.push(
    element("details", { className: ["vk-pr__reveal"] }, [
      element("summary", {}, [
        element("span", { className: ["vk-pr__verdict"], "data-vk-verdict": "" }, []),
        element("span", { className: ["vk-pr__summary-text"] }, [
          text(spec.options.length > 0 ? "Show the answer" : "Think it through, then reveal"),
        ]),
      ]),
      element("div", { className: ["vk-pr__answer"] }, [
        element("div", { className: ["vk-console"] }, [
          element("span", { className: ["vk-console__label"] }, [text(spec.error ? "Actual result" : "Actual output")]),
          element("samp", { className: ["vk-console__out"] }, consoleLines),
        ]),
        element("p", { className: ["vk-pr__why"] }, [text(spec.why)]),
      ]),
    ])
  );

  const figure = shell({
    kind: "predict-output",
    index,
    title: spec.title,
    steps: 1,
    wide: false,
    body: [element("div", { className: ["vk-pr__body"] }, body)],
  });
  const props = figure.properties as Record<string, unknown>;
  props["data-vk-predict"] = "";
  if (spec.answer !== null) props["data-vk-answer"] = String(spec.answer);
  return figure;
}
