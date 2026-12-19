import type { Element, ElementContent } from "hast";
import { element, text } from "../hast";
import { Reader, parseJson } from "../visual-kit/read";

/**
 * The capacity lab: demand over time against the capacity you pay for, under
 * a few strategies (buy for the peak, buy for the average, rent what you
 * use). Each period is a column: the part of demand you served, the capacity
 * you paid for that sat idle, and the demand you had to turn away.
 *
 * Every number on screen is computed here from `demand`, never written by
 * hand, so a lesson can't claim a figure the chart doesn't show. The chart
 * shares one scale across strategies, so switching shows the real change.
 *
 * Rendering contract (components/cloud-kit.tsx):
 *   figure[data-ck="capacity-lab"]   data-ck-active
 *   [data-ck-pick="k"]               strategy buttons
 *   li[data-ck-v]                    per column, "s,i,u,c" percentages per
 *                                    strategy joined by "|"; the enhancer
 *                                    copies the active one into --s --i --u --c
 *   [data-ck-strategy="k"]           note and stats, one per strategy
 *   tr[data-ck-row="k"]              comparison rows
 * Without script the first strategy is drawn and every note shows.
 */

type Capacity = "peak" | "average" | "follow" | number;

type Strategy = {
  label: string;
  capacity: Capacity;
  headroom: number;
  rate: "own" | "rent";
  note: string;
};

type LabSpec = {
  title: string;
  intro?: string;
  unit: string;
  period: string;
  labels: string[];
  demand: number[];
  cost?: { own: number; rent: number; currency: string };
  strategies: Strategy[];
};

type Result = {
  capacity: number[];
  paid: number;
  served: number;
  idle: number;
  unmet: number;
  unmetPeriods: number;
  bill?: number;
};

function parseLab(source: string): LabSpec {
  const reader = new Reader();
  const root = reader.object(parseJson(source), "block", [
    "title",
    "intro",
    "unit",
    "period",
    "labels",
    "demand",
    "cost",
    "strategies",
  ]);
  if (!root) {
    reader.done();
    throw new Error("unreachable");
  }

  const title = reader.text(root, "title", "block", { max: 80 });
  const intro = reader.text(root, "intro", "block", { optional: true, max: 220 });
  const unit = reader.text(root, "unit", "block", { max: 24 });
  const period = reader.text(root, "period", "block", { max: 16 });

  const labels = reader
    .array(root, "labels", "block", { min: 6, max: 24 })
    .map((label, i) => reader.checkText(label, `block.labels[${i}]`, { max: 4 }) ?? "");
  const demand = reader
    .array(root, "demand", "block", { min: 6, max: 24 })
    .map((value, i) => {
      if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
        reader.fail(`block.demand[${i}]`, "must be a whole number, 0 or more");
        return 0;
      }
      return value;
    });
  if (labels.length !== demand.length) {
    reader.fail("block.labels", `has ${labels.length} labels for ${demand.length} demand values`);
  }

  let cost: LabSpec["cost"];
  if (root.cost !== undefined) {
    const c = reader.object(root.cost, "block.cost", ["own", "rent", "currency"]);
    if (c) {
      cost = {
        own: reader.integer(c, "own", "block.cost", { min: 1, max: 100000 }) ?? 1,
        rent: reader.integer(c, "rent", "block.cost", { min: 1, max: 100000 }) ?? 1,
        currency: reader.text(c, "currency", "block.cost", { max: 3 }),
      };
    }
  }

  const strategies: Strategy[] = reader
    .array(root, "strategies", "block", { min: 2, max: 4 })
    .map((value, i) => {
      const at = `block.strategies[${i}]`;
      const s = reader.object(value, at, ["label", "capacity", "headroom", "rate", "note"]);
      if (!s) return { label: "", capacity: "peak", headroom: 0, rate: "own", note: "" };
      let capacity: Capacity = "peak";
      if (typeof s.capacity === "number") {
        capacity = reader.integer(s, "capacity", at, { min: 0, max: 100000 }) ?? 0;
      } else {
        capacity = reader.oneOf(s, "capacity", at, ["peak", "average", "follow"] as const);
      }
      const headroom = reader.integer(s, "headroom", at, { min: 0, max: 100, optional: true }) ?? 0;
      if (capacity !== "follow" && s.headroom !== undefined) {
        reader.fail(`${at}.headroom`, "only applies to \"capacity\": \"follow\"");
      }
      const rate = reader.oneOf(
        s,
        "rate",
        at,
        ["own", "rent"] as const,
        capacity === "follow" ? "rent" : "own"
      );
      return {
        label: reader.text(s, "label", at, { max: 28 }),
        capacity,
        headroom,
        rate,
        note: reader.text(s, "note", at, { max: 300 }),
      };
    });

  reader.done();
  return {
    title,
    intro,
    unit,
    period,
    labels,
    demand,
    cost,
    strategies,
  };
}

function simulate(spec: LabSpec, strategy: Strategy): Result {
  const peak = Math.max(...spec.demand);
  const mean = spec.demand.reduce((a, b) => a + b, 0) / spec.demand.length;
  const capacity = spec.demand.map((d) => {
    if (strategy.capacity === "peak") return peak;
    if (strategy.capacity === "average") return Math.ceil(mean);
    if (strategy.capacity === "follow") {
      return Math.ceil((d * (100 + strategy.headroom)) / 100);
    }
    return strategy.capacity;
  });
  let paid = 0;
  let served = 0;
  let idle = 0;
  let unmet = 0;
  let unmetPeriods = 0;
  spec.demand.forEach((d, i) => {
    const c = capacity[i];
    paid += c;
    served += Math.min(c, d);
    idle += Math.max(c - d, 0);
    unmet += Math.max(d - c, 0);
    if (d > c) unmetPeriods += 1;
  });
  const bill = spec.cost
    ? paid * (strategy.rate === "own" ? spec.cost.own : spec.cost.rent)
    : undefined;
  return { capacity, paid, served, idle, unmet, unmetPeriods, bill };
}

/** A round axis maximum a little above `value`, and its gridline step. */
function niceScale(value: number): { max: number; step: number } {
  const raw = value / 4;
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(raw, 1)));
  const step =
    [1, 2, 2.5, 3, 5, 10].map((m) => m * magnitude).find((s) => s * 4 >= value) ??
    10 * magnitude;
  return { max: step * 4, step };
}

const number = new Intl.NumberFormat("en-US");

function pct(part: number, whole: number): string {
  return whole === 0 ? "0%" : `${Math.round((part / whole) * 100)}%`;
}

function money(spec: LabSpec, value: number | undefined): string {
  if (value === undefined || !spec.cost) return "";
  return `${spec.cost.currency}${number.format(value)}`;
}

function percentOf(value: number, max: number): string {
  return `${((value / max) * 100).toFixed(2)}%`;
}

function columnValues(spec: LabSpec, result: Result, i: number, max: number): string {
  const d = spec.demand[i];
  const c = result.capacity[i];
  return [
    percentOf(Math.min(c, d), max),
    percentOf(Math.max(c - d, 0), max),
    percentOf(Math.max(d - c, 0), max),
    percentOf(c, max),
  ].join(",");
}

function stats(spec: LabSpec, strategy: Strategy, result: Result): ElementContent[] {
  const one = spec.unit.replace(/s$/, "");
  const unitPeriods = `${one}-${spec.period}s`;
  const parts: ElementContent[] = [
    element("span", {}, [
      element("strong", {}, [text(number.format(result.paid))]),
      text(` ${unitPeriods} paid for`),
    ]),
    element("span", {}, [
      element("strong", {}, [text(pct(result.idle, result.paid))]),
      text(" of it sat idle"),
    ]),
    element("span", { "data-ck-tone": result.unmet > 0 ? "bad" : "ok" }, result.unmet > 0
      ? [
          element("strong", {}, [text(number.format(result.unmet))]),
          text(` ${unitPeriods} of demand turned away`),
        ]
      : [element("strong", {}, [text("No")]), text(" demand turned away")]),
  ];
  if (result.bill !== undefined && spec.cost) {
    const price = strategy.rate === "own" ? spec.cost.own : spec.cost.rent;
    parts.push(
      element("span", {}, [
        element("strong", {}, [text(money(spec, result.bill))]),
        text(
          ` in total, at ${money(spec, price)} per ${strategy.rate === "own" ? "owned" : "rented"} ${one} ${/^[aeiou]/i.test(spec.period) ? "an" : "a"} ${spec.period}`
        ),
      ])
    );
  }
  return parts;
}

export function capacityLab(source: string, index: number): Element {
  const spec = parseLab(source);
  const id = `ck-cap-${index}`;
  const results = spec.strategies.map((s) => simulate(spec, s));
  const top = Math.max(...spec.demand, ...results.flatMap((r) => r.capacity));
  const scale = niceScale(top);

  const head = element("figcaption", { className: ["ck__head"] }, [
    element("span", { className: ["ck__kind"] }, [text("Lab")]),
    element("span", { className: ["ck__title"], id: `${id}-title` }, [text(spec.title)]),
    ...(spec.intro
      ? [element("span", { className: ["ck__intro"] }, [text(spec.intro)])]
      : []),
  ]);

  const picks = element(
    "div",
    { className: ["ck-cap__picks"], role: "group", "aria-label": "Strategy" },
    spec.strategies.map((s, k) =>
      element(
        "button",
        {
          type: "button",
          className: ["ck-cap__pick"],
          "data-ck-pick": String(k),
          "aria-pressed": k === 0 ? "true" : "false",
          "aria-controls": `${id}-chart`,
        },
        [text(s.label)]
      )
    )
  );

  const grid: ElementContent[] = [];
  for (let v = 0; v <= scale.max; v += scale.step) {
    grid.push(
      element(
        "span",
        { className: ["ck-cap__gridline"], style: `bottom: ${percentOf(v, scale.max)}` },
        [element("span", { className: ["ck-cap__tick"] }, [text(number.format(v))])]
      )
    );
  }

  const columns = spec.labels.map((label, i) => {
    const values = results.map((r) => columnValues(spec, r, i, scale.max));
    const [s, idle, u, c] = values[0].split(",");
    return element(
      "li",
      {
        className: ["ck-cap__col"],
        "data-ck-v": values.join("|"),
        style: `--s: ${s}; --i: ${idle}; --u: ${u}; --c: ${c}`,
      },
      [
        element("span", { className: ["ck-cap__stack"] }, [
          element("span", { className: ["ck-cap__seg", "ck-cap__seg--served"] }, []),
          element("span", { className: ["ck-cap__seg", "ck-cap__seg--idle"] }, []),
          element("span", { className: ["ck-cap__seg", "ck-cap__seg--unmet"] }, []),
        ]),
        element("span", { className: ["ck-cap__line"] }, []),
        element("span", { className: ["ck-cap__label"] }, [text(label)]),
      ]
    );
  });

  const describe = (k: number) => {
    const r = results[k];
    return `${spec.strategies[k].label}: ${number.format(r.paid)} ${spec.unit.replace(/s$/, "")}-${spec.period}s paid for, ${pct(r.idle, r.paid)} idle, ${number.format(r.unmet)} turned away.`;
  };

  const chart = element(
    "div",
    {
      className: ["ck-cap__chart"],
      id: `${id}-chart`,
      role: "img",
      "aria-label": `${spec.unit} needed each ${spec.period}, against the capacity paid for. ${describe(0)}`,
      "data-ck-labels": spec.strategies.map((_, k) => describe(k)).join("|"),
    },
    [
      element("span", { className: ["ck-cap__axis-label"] }, [text(spec.unit)]),
      element("div", { className: ["ck-cap__plot"] }, [
        element("div", { className: ["ck-cap__grid"], "aria-hidden": "true" }, grid),
        element("ol", { className: ["ck-cap__cols"], "aria-hidden": "true" }, columns),
      ]),
    ]
  );

  const legend = element("ul", { className: ["ck-cap__legend"], "aria-hidden": "true" }, [
    element("li", { "data-key": "served" }, [text("Demand served")]),
    element("li", { "data-key": "idle" }, [text("Paid for, sat idle")]),
    element("li", { "data-key": "unmet" }, [text("Demand turned away")]),
    element("li", { "data-key": "line" }, [text("Capacity you pay for")]),
  ]);

  const notes = element(
    "div",
    { className: ["ck-cap__notes"] },
    spec.strategies.map((s, k) =>
      element(
        "div",
        {
          className: ["ck-cap__note"],
          "data-ck-strategy": String(k),
          ...(k === 0 ? {} : { "data-ck-off": "" }),
        },
        [
          element("p", { className: ["ck-cap__stats"] }, stats(spec, s, results[k])),
          element("p", { className: ["ck-cap__say"] }, [
            element("span", { className: ["ck-cap__say-label"] }, [text(s.label)]),
            text(s.note),
          ]),
        ]
      )
    )
  );

  const headers = ["Strategy", "Idle", "Turned away"];
  if (spec.cost) headers.push("Bill");
  const table = element("table", { className: ["ck-cap__table"] }, [
    element("thead", {}, [
      element(
        "tr",
        {},
        headers.map((h) => element("th", { scope: "col" }, [text(h)]))
      ),
    ]),
    element(
      "tbody",
      {},
      spec.strategies.map((s, k) => {
        const r = results[k];
        const cells: ElementContent[] = [
          element("th", { scope: "row" }, [text(s.label)]),
          element("td", {}, [text(pct(r.idle, r.paid))]),
          element("td", { "data-ck-tone": r.unmet > 0 ? "bad" : "ok" }, [
            text(
              r.unmet > 0
                ? `${pct(r.unmet, r.served + r.unmet)} of demand`
                : "none"
            ),
          ]),
        ];
        if (spec.cost) cells.push(element("td", {}, [text(money(spec, r.bill))]));
        return element(
          "tr",
          { "data-ck-row": String(k), ...(k === 0 ? { "aria-current": "true" } : {}) },
          cells
        );
      })
    ),
  ]);

  return element(
    "figure",
    {
      className: ["ck", "ck-cap"],
      id,
      "data-ck": "capacity-lab",
      "data-ck-active": "0",
      "aria-labelledby": `${id}-title`,
    },
    [
      head,
      picks,
      element("div", { className: ["ck-cap__body"] }, [chart, legend, notes]),
      element("div", { className: ["ck-cap__compare"] }, [table]),
    ]
  );
}
