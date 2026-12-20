import type { Element, ElementContent, Root, RootContent } from "hast";
import { element, text } from "../hast";

/**
 * A run of two or more exam-style questions with nothing between them (the
 * "Check yourself" section of a lesson) becomes a deck: one card at a time on
 * a visible stack, the next one unlocked by answering, and a score card at
 * the end. Nothing to author: the grouping happens here, after the questions
 * are built. Without JavaScript the cards simply stack as before.
 */

const isQuestion = (node: RootContent | ElementContent): node is Element =>
  node.type === "element" &&
  node.tagName === "section" &&
  node.properties?.["data-ck"] === "exam-question";

const isBlank = (node: RootContent | ElementContent) =>
  node.type === "text" && node.value.trim() === "";

/** All the text inside an element, for the score card's question list. */
function textOf(node: ElementContent): string {
  if (node.type === "text") return node.value;
  if (node.type === "element") return node.children.map(textOf).join("");
  return "";
}

function stemOf(question: Element): string {
  const stem = question.children.find(
    (child): child is Element =>
      child.type === "element" &&
      Array.isArray(child.properties?.className) &&
      child.properties.className.includes("ck-q__stem")
  );
  const full = stem ? textOf(stem).replace(/\s+/g, " ").trim() : "";
  return full.length > 110 ? `${full.slice(0, 110).replace(/\s+\S*$/, "")}…` : full;
}

function questionDeck(questions: Element[], index: number): Element {
  const total = questions.length;
  const id = `ck-deck-${index}`;

  questions.forEach((question, i) => {
    question.properties = {
      ...question.properties,
      "data-ck-card": String(i),
      tabIndex: -1,
      ...(i > 0 ? { "data-ck-off": "" } : {}),
    };
  });

  const dots = questions.map((_, i) =>
    element("li", {}, [
      element(
        "button",
        {
          type: "button",
          className: ["ck-deck__dot"],
          "data-ck-deck-go": String(i),
          "aria-label": `Question ${i + 1}`,
          ...(i === 0 ? { "aria-current": "step" } : { disabled: true }),
        },
        [text(String(i + 1))]
      ),
    ])
  );

  const bar = element("div", { className: ["ck-deck__bar"] }, [
    element("p", { className: ["ck-deck__count"], "aria-live": "polite" }, [
      text("Question "),
      element("b", { "data-ck-deck-n": "" }, [text("1")]),
      text(` of ${total}`),
    ]),
    element("ol", { className: ["ck-deck__dots"], "aria-label": "Questions" }, dots),
  ]);

  const end = element(
    "section",
    {
      className: ["ck-deck__end"],
      "data-ck-end": "",
      "data-ck-off": "",
      tabIndex: -1,
      "aria-label": "Your score",
    },
    [
      element("p", { className: ["ck-deck__end-kind"] }, [text("Check complete")]),
      element("p", { className: ["ck-deck__end-score"] }, [
        element("b", { "data-ck-deck-score": "" }, [text("0")]),
        element("span", {}, [text(` of ${total} right`)]),
      ]),
      element("p", { className: ["ck-deck__end-line"], "data-ck-deck-line": "" }, []),
      element(
        "ol",
        { className: ["ck-deck__end-list"] },
        questions.map((question, i) =>
          element("li", {}, [
            element(
              "button",
              { type: "button", className: ["ck-deck__end-row"], "data-ck-deck-go": String(i) },
              [
                element("span", { className: ["ck-deck__end-n"] }, [text(String(i + 1))]),
                element(
                  "span",
                  { className: ["ck-deck__end-mark"], "data-ck-deck-mark": String(i) },
                  []
                ),
                element("span", { className: ["ck-deck__end-stem"] }, [text(stemOf(question))]),
              ]
            ),
          ])
        )
      ),
      element(
        "button",
        { type: "button", className: ["ck-deck__restart"], "data-ck-deck-restart": "" },
        [text("Go through them again")]
      ),
    ]
  );

  const stage = element("div", { className: ["ck-deck__stage"] }, [
    element("span", { className: ["ck-deck__plate"], "aria-hidden": "true" }, []),
    element("span", { className: ["ck-deck__plate"], "aria-hidden": "true" }, []),
    ...questions,
    end,
  ]);

  const nav = element("div", { className: ["ck-deck__nav"] }, [
    element(
      "button",
      { type: "button", className: ["ck-deck__prev"], "data-ck-deck-prev": "", disabled: true },
      [text("Previous")]
    ),
    element("p", { className: ["ck-deck__hint"] }, [text("Answer it to unlock the next one")]),
    element(
      "button",
      { type: "button", className: ["ck-deck__next"], "data-ck-deck-next": "", disabled: true },
      [text(total > 1 ? "Next question" : "See your score")]
    ),
  ]);

  return element(
    "div",
    {
      className: ["ck", "ck-deck"],
      id,
      "data-ck": "deck",
      "data-ck-at": "0",
      "data-ck-total": String(total),
      "data-ck-left": String(Math.min(2, total - 1)),
      role: "region",
      "aria-label": `Check yourself: ${total} questions, one at a time`,
    },
    [bar, stage, nav]
  );
}

/** Group every run of two or more adjacent exam-style questions into a deck. */
export function groupQuestionDecks(tree: Root) {
  const kids = tree.children;
  const out: RootContent[] = [];
  let count = 0;
  let i = 0;
  while (i < kids.length) {
    const node = kids[i];
    if (isQuestion(node)) {
      const run: Element[] = [node];
      let last = i;
      let j = i + 1;
      while (j < kids.length && (isBlank(kids[j]) || isQuestion(kids[j]))) {
        const next = kids[j];
        if (isQuestion(next)) {
          run.push(next);
          last = j;
        }
        j += 1;
      }
      if (run.length >= 2) {
        count += 1;
        out.push(questionDeck(run, count));
        i = last + 1;
        continue;
      }
    }
    out.push(node);
    i += 1;
  }
  tree.children = out;
}
