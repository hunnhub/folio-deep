import type { Element, ElementContent } from "hast";
import { element, text } from "../hast";
import { Reader, parseJson } from "../visual-kit/read";

/**
 * The shape of an exam at a glance: every question as a dot (the unscored
 * ones shown lighter, though on the real exam they look the same), the time
 * and the pass mark, and how the scored questions split across the domains.
 * Question counts per domain are computed from the weights, so the figure
 * can't disagree with the exam guide it was given.
 */

type Domain = { name: string; weight: number };

type BlueprintSpec = {
  title: string;
  questions: number;
  unscored: number;
  minutes: number;
  pass: number;
  scale: [number, number];
  domains: Domain[];
};

function parseBlueprint(source: string): BlueprintSpec {
  const reader = new Reader();
  const root = reader.object(parseJson(source), "block", [
    "title",
    "questions",
    "unscored",
    "minutes",
    "pass",
    "scale",
    "domains",
  ]);
  if (!root) {
    reader.done();
    throw new Error("unreachable");
  }
  const title = reader.text(root, "title", "block", { max: 80 });
  const questions = reader.integer(root, "questions", "block", { min: 10, max: 200 }) ?? 10;
  const unscored = reader.integer(root, "unscored", "block", { min: 0, max: 100 }) ?? 0;
  if (unscored >= questions) reader.fail("block.unscored", "must be fewer than the questions");
  const minutes = reader.integer(root, "minutes", "block", { min: 10, max: 600 }) ?? 10;
  const pass = reader.integer(root, "pass", "block", { min: 1, max: 10000 }) ?? 1;
  const scaleRaw = reader.array(root, "scale", "block", { min: 2, max: 2 });
  const scale: [number, number] = [Number(scaleRaw[0] ?? 0), Number(scaleRaw[1] ?? 0)];
  if (!scaleRaw.every((v) => typeof v === "number") || scale[0] >= scale[1]) {
    reader.fail("block.scale", "must be [lowest, highest] score");
  } else if (pass < scale[0] || pass > scale[1]) {
    reader.fail("block.pass", "must sit inside the scale");
  }
  const domains: Domain[] = reader
    .array(root, "domains", "block", { min: 2, max: 6 })
    .map((value, i) => {
      const at = `block.domains[${i}]`;
      const d = reader.object(value, at, ["name", "weight"]);
      if (!d) return { name: "", weight: 0 };
      return {
        name: reader.text(d, "name", at, { max: 40 }),
        weight: reader.integer(d, "weight", at, { min: 1, max: 100 }) ?? 0,
      };
    });
  const total = domains.reduce((sum, d) => sum + d.weight, 0);
  if (domains.length > 0 && total !== 100) {
    reader.fail("block.domains", `weights add up to ${total}, not 100`);
  }
  reader.done();
  return { title, questions, unscored, minutes, pass, scale, domains };
}

/** Spread `count` marked positions over `total` slots, evenly but not in a pattern. */
function scatter(total: number, count: number): Set<number> {
  const picked = new Set<number>();
  if (count === 0) return picked;
  const stride = total / count;
  let seed = 7;
  for (let k = 0; k < count; k += 1) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const jitter = (seed / 2147483648) * stride * 0.9;
    let slot = Math.min(total - 1, Math.floor(k * stride + jitter));
    while (picked.has(slot)) slot = (slot + 1) % total;
    picked.add(slot);
  }
  return picked;
}

/** Largest-remainder rounding, so the counts always add up to `total`. */
function split(total: number, weights: number[]): number[] {
  const exact = weights.map((w) => (w / 100) * total);
  const counts = exact.map(Math.floor);
  let left = total - counts.reduce((a, b) => a + b, 0);
  const order = exact
    .map((value, i) => ({ i, rest: value - Math.floor(value) }))
    .sort((a, b) => b.rest - a.rest);
  for (const { i } of order) {
    if (left <= 0) break;
    counts[i] += 1;
    left -= 1;
  }
  return counts;
}

const number = new Intl.NumberFormat("en-US");

export function examBlueprint(source: string, index: number): Element {
  const spec = parseBlueprint(source);
  const id = `ck-bp-${index}`;
  const scored = spec.questions - spec.unscored;
  const unscored = scatter(spec.questions, spec.unscored);
  const counts = split(scored, spec.domains.map((d) => d.weight));
  const seconds = Math.round((spec.minutes * 60) / spec.questions);

  const dots: ElementContent[] = [];
  for (let q = 0; q < spec.questions; q += 1) {
    dots.push(
      element("span", {
        className: ["ck-bp__dot"],
        ...(unscored.has(q) ? { "data-unscored": "" } : {}),
      })
    );
  }

  const fact = (value: string, label: string, detail: string): Element =>
    element("div", { className: ["ck-bp__fact"] }, [
      element("dt", {}, [
        element("span", { className: ["ck-bp__value"] }, [text(value)]),
        text(` ${label}`),
      ]),
      element("dd", {}, [text(detail)]),
    ]);

  const facts = element("dl", { className: ["ck-bp__facts"] }, [
    fact(String(spec.questions), "questions", `${scored} scored and ${spec.unscored} unscored, mixed in and unmarked.`),
    fact(String(spec.minutes), "minutes", `About ${seconds} seconds a question, which is plenty if you keep moving.`),
    fact(
      number.format(spec.pass),
      "to pass",
      `On a scaled score from ${number.format(spec.scale[0])} to ${number.format(spec.scale[1])}. A blank answer scores the same as a wrong one, so never leave one blank.`
    ),
  ]);

  const segments = spec.domains.map((d, k) =>
    element(
      "span",
      {
        className: ["ck-bp__seg"],
        style: `flex-grow: ${d.weight}`,
        "data-domain": String(k + 1),
      },
      [element("span", { className: ["ck-bp__seg-text"] }, [text(`${d.weight}%`)])]
    )
  );

  const rows = spec.domains.map((d, k) =>
    element("li", { className: ["ck-bp__row"], "data-domain": String(k + 1) }, [
      element("span", { className: ["ck-bp__swatch"], "aria-hidden": "true" }, []),
      element("span", { className: ["ck-bp__name"] }, [
        text(`Domain ${k + 1} · ${d.name}`),
      ]),
      element("span", { className: ["ck-bp__weight"] }, [text(`${d.weight}%`)]),
      element("span", { className: ["ck-bp__count"] }, [
        text(`about ${counts[k]} questions`),
      ]),
    ])
  );

  return element(
    "figure",
    { className: ["ck", "ck-bp"], id, "data-ck": "exam-blueprint", "aria-labelledby": `${id}-title` },
    [
      element("figcaption", { className: ["ck__head"] }, [
        element("span", { className: ["ck__kind"] }, [text("The exam")]),
        element("span", { className: ["ck__title"], id: `${id}-title` }, [text(spec.title)]),
      ]),
      element("div", { className: ["ck-bp__top"] }, [
        element("div", { className: ["ck-bp__questions"] }, [
          element(
            "div",
            {
              className: ["ck-bp__grid"],
              role: "img",
              "aria-label": `${spec.questions} questions: ${scored} scored and ${spec.unscored} unscored, mixed in at random.`,
            },
            dots
          ),
          element("p", { className: ["ck-bp__key"] }, [
            element("span", { "data-key": "scored" }, [text(`Scored (${scored})`)]),
            element("span", { "data-key": "unscored" }, [
              text(`Unscored (${spec.unscored}). Lighter here only: on the exam they look the same.`),
            ]),
          ]),
        ]),
        facts,
      ]),
      element("div", { className: ["ck-bp__split"] }, [
        element("p", { className: ["ck-bp__split-title"] }, [
          text(`Where the ${scored} scored questions come from`),
        ]),
        element("div", { className: ["ck-bp__bar"], "aria-hidden": "true" }, segments),
        element("ol", { className: ["ck-bp__rows"], role: "list" }, rows),
      ]),
    ]
  );
}
