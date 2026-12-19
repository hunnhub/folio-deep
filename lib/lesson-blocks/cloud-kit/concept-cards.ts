import type { Element, ElementContent } from "hast";
import { element, text } from "../hast";
import { Reader, parseJson } from "../visual-kit/read";

/**
 * Concept cards: a small set of named ideas the exam treats as a list (the
 * six advantages, the Well-Architected pillars, the 7 Rs, the storage
 * classes, the support plans). Each card says what the idea means, the words
 * an exam question uses when it points at it, and the neighbour it is most
 * often confused with. Static: no script, prints as is.
 */

type Card = {
  name: string;
  tag?: string;
  body: string;
  cues: string[];
  not?: string;
};

type CardsSpec = { title?: string; cards: Card[] };

function parseCards(source: string): CardsSpec {
  const reader = new Reader();
  const root = reader.object(parseJson(source), "block", ["title", "cards"]);
  if (!root) {
    reader.done();
    throw new Error("unreachable");
  }
  const title = reader.text(root, "title", "block", { optional: true, max: 80 });
  const cards: Card[] = reader
    .array(root, "cards", "block", { min: 2, max: 9 })
    .map((value, i) => {
      const at = `block.cards[${i}]`;
      const card = reader.object(value, at, ["name", "tag", "body", "cues", "not"]);
      if (!card) return { name: "", body: "", cues: [] };
      return {
        name: reader.text(card, "name", at, { max: 70 }),
        tag: reader.text(card, "tag", at, { optional: true, max: 24 }),
        body: reader.text(card, "body", at, { max: 260 }),
        cues: reader
          .array(card, "cues", at, { min: 0, max: 4, optional: true })
          .map((cue, j) => reader.checkText(cue, `${at}.cues[${j}]`, { max: 60 }) ?? ""),
        not: reader.text(card, "not", at, { optional: true, max: 200 }),
      };
    });
  reader.done();
  return { title, cards };
}

export function conceptCards(source: string, index: number): Element {
  const spec = parseCards(source);
  const id = `ck-cards-${index}`;

  const cards = spec.cards.map((card) => {
    const children: ElementContent[] = [];
    if (card.tag) {
      children.push(element("p", { className: ["ck-card__tag"] }, [text(card.tag)]));
    }
    children.push(
      element("p", { className: ["ck-card__name"] }, [text(card.name)]),
      element("p", { className: ["ck-card__body"] }, [text(card.body)])
    );
    if (card.cues.length > 0) {
      children.push(
        element("p", { className: ["ck-card__cues"] }, [
          element("span", { className: ["ck-card__label"] }, [text("Exam says")]),
          ...card.cues.map((cue) =>
            element("span", { className: ["ck-card__chip"] }, [text(cue)])
          ),
        ])
      );
    }
    if (card.not) {
      children.push(
        element("p", { className: ["ck-card__not"] }, [
          element("span", { className: ["ck-card__label"] }, [text("Not to be confused with")]),
          text(card.not),
        ])
      );
    }
    return element("li", { className: ["ck-card"] }, children);
  });

  const children: ElementContent[] = [];
  if (spec.title) {
    children.push(
      element("figcaption", { className: ["ck__head"] }, [
        element("span", { className: ["ck__title"], id: `${id}-title` }, [text(spec.title)]),
      ])
    );
  }
  children.push(element("ul", { className: ["ck-cards__grid"], role: "list" }, cards));

  return element(
    "figure",
    {
      className: ["ck", "ck-cards"],
      id,
      "data-ck": "concept-cards",
      ...(spec.title ? { "aria-labelledby": `${id}-title` } : {}),
    },
    children
  );
}
