import type { Element, ElementContent } from "hast";
import { element, text } from "../hast";
import { Reader, parseJson } from "../visual-kit/read";

/**
 * A definition taken apart. The exam reuses AWS's own definitions almost
 * word for word, so each phrase that carries meaning is marked in the
 * sentence and explained in a card below: what it means, and what it
 * replaces (or is contrasted with). Static: no script, prints as is.
 */

type Part = { phrase: string; means: string; contrast?: string };

type DefinitionSpec = {
  term: string;
  by?: string;
  sentence: string;
  parts: Part[];
  meansLabel: string;
  contrastLabel: string;
};

function parseDefinition(source: string): DefinitionSpec {
  const reader = new Reader();
  const root = reader.object(parseJson(source), "block", [
    "term",
    "by",
    "sentence",
    "parts",
    "meansLabel",
    "contrastLabel",
  ]);
  if (!root) {
    reader.done();
    throw new Error("unreachable");
  }
  const term = reader.text(root, "term", "block", { max: 60 });
  const by = reader.text(root, "by", "block", { optional: true, max: 60 });
  const sentence = reader.text(root, "sentence", "block", { max: 260 });
  const parts: Part[] = reader
    .array(root, "parts", "block", { min: 2, max: 6 })
    .map((value, i) => {
      const at = `block.parts[${i}]`;
      const p = reader.object(value, at, ["phrase", "means", "contrast"]);
      if (!p) return { phrase: "", means: "" };
      const phrase = reader.text(p, "phrase", at, { max: 60 });
      if (phrase && !sentence.includes(phrase)) {
        reader.fail(`${at}.phrase`, `"${phrase}" does not appear in the sentence (case matters)`);
      }
      return {
        phrase,
        means: reader.text(p, "means", at, { max: 200 }),
        contrast: reader.text(p, "contrast", at, { optional: true, max: 200 }),
      };
    });
  const meansLabel = reader.text(root, "meansLabel", "block", { optional: true, max: 30 }) ?? "What it means";
  const contrastLabel = reader.text(root, "contrastLabel", "block", { optional: true, max: 40 }) ?? "Instead of";

  // Phrases must appear in order and must not overlap, so the numbers read left to right.
  let at = 0;
  parts.forEach((part, i) => {
    const found = sentence.indexOf(part.phrase, at);
    if (part.phrase && sentence.includes(part.phrase) && found < 0) {
      reader.fail(`block.parts[${i}].phrase`, "phrases must appear in the sentence in the order listed");
    }
    if (found >= 0) at = found + part.phrase.length;
  });

  reader.done();
  return { term, by, sentence, parts, meansLabel, contrastLabel };
}

export function definitionBlock(source: string, index: number): Element {
  const spec = parseDefinition(source);
  const id = `ck-def-${index}`;

  const sentence: ElementContent[] = [];
  let at = 0;
  spec.parts.forEach((part, i) => {
    const start = spec.sentence.indexOf(part.phrase, at);
    if (start > at) sentence.push(text(spec.sentence.slice(at, start)));
    sentence.push(
      element("span", { className: ["ck-def__phrase"] }, [
        text(part.phrase),
        element("span", { className: ["ck-def__n"], "aria-hidden": "true" }, [text(String(i + 1))]),
      ])
    );
    at = start + part.phrase.length;
  });
  if (at < spec.sentence.length) sentence.push(text(spec.sentence.slice(at)));

  const cards = spec.parts.map((part, i) => {
    const children: ElementContent[] = [
      element("p", { className: ["ck-def__card-phrase"] }, [
        element("span", { className: ["ck-def__n"], "aria-hidden": "true" }, [text(String(i + 1))]),
        text(part.phrase),
      ]),
      element("p", { className: ["ck-def__means"] }, [
        element("span", { className: ["ck-def__label"] }, [text(spec.meansLabel)]),
        text(part.means),
      ]),
    ];
    if (part.contrast) {
      children.push(
        element("p", { className: ["ck-def__contrast"] }, [
          element("span", { className: ["ck-def__label"] }, [text(spec.contrastLabel)]),
          text(part.contrast),
        ])
      );
    }
    return element("li", { className: ["ck-def__card"] }, children);
  });

  return element(
    "figure",
    { className: ["ck", "ck-def"], id, "data-ck": "definition", "aria-labelledby": `${id}-title` },
    [
      element("figcaption", { className: ["ck__head"] }, [
        element("span", { className: ["ck__kind"] }, [text(spec.by ?? "Definition")]),
        element("span", { className: ["ck__title"], id: `${id}-title` }, [text(spec.term)]),
      ]),
      element("p", { className: ["ck-def__sentence"] }, sentence),
      element("ol", { className: ["ck-def__cards"], role: "list" }, cards),
    ]
  );
}
