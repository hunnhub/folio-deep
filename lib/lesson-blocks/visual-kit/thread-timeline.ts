import type { Element, ElementContent } from "hast";
import { element, text } from "../hast";
import { CAPTION_WORDS, MAX_STEPS, captionList, shell } from "./chrome";
import { Reader, parseJson } from "./read";

/**
 * Thread timeline: two or three threads side by side, one action per row,
 * with the shared state in the last column. Rows arrive one step at a time,
 * so the interleaving that causes the bug is the thing you watch happen.
 */

const MARKS = ["ok", "bad", "wait"] as const;
type Mark = (typeof MARKS)[number];

type Row = {
  thread: number;
  action: string;
  note?: string;
  shared?: string;
  mark?: Mark;
  caption: string;
};
type TimelineSpec = {
  title: string;
  intro?: string;
  threads: string[];
  sharedLabel?: string;
  rows: Row[];
};

function parseTimeline(source: string): TimelineSpec {
  const reader = new Reader();
  const root = reader.object(parseJson(source), "block", ["title", "intro", "threads", "shared", "steps"]);
  if (!root) {
    reader.done();
    throw new Error("unreachable");
  }
  const title = reader.text(root, "title", "block", { max: 80 });
  const intro = reader.text(root, "intro", "block", { optional: true, max: 200 });
  const threads = reader
    .array(root, "threads", "block", { min: 2, max: 3 })
    .map((t, i) => reader.checkText(t, `block.threads[${i}]`, { max: 18 }) ?? "?");
  const sharedLabel = reader.text(root, "shared", "block", { optional: true, max: 24 });
  const rows = reader.array(root, "steps", "block", { min: 1, max: MAX_STEPS }).map((raw, s): Row => {
    const at = `steps[${s}]`;
    const row = reader.object(raw, at, ["thread", "action", "note", "shared", "mark", "caption"]);
    if (!row) return { thread: 0, action: "", caption: "" };
    const shared = reader.text(row, "shared", at, { optional: true, max: 24 });
    if (shared && !sharedLabel) reader.fail(`${at}.shared`, "set the block's shared label first");
    return {
      thread: reader.integer(row, "thread", at, { min: 0, max: threads.length - 1 }) ?? 0,
      action: reader.text(row, "action", at, { max: 40 }),
      note: reader.text(row, "note", at, { optional: true, max: 30 }),
      shared,
      mark: row.mark === undefined ? undefined : reader.oneOf(row, "mark", at, MARKS),
      caption: reader.text(row, "caption", at, { maxWords: CAPTION_WORDS }),
    };
  });
  reader.done();
  return { title, intro, threads, sharedLabel, rows };
}

export function threadTimeline(source: string, index: number): Element {
  const spec = parseTimeline(source);
  const columns = spec.threads.length + (spec.sharedLabel ? 1 : 0);

  const head = element(
    "div",
    { className: ["vk-tt__row", "vk-tt__row--head"], role: "row" },
    [
      element("span", { className: ["vk-tt__time"], role: "columnheader" }, [text("t")]),
      ...spec.threads.map((t) => element("span", { className: ["vk-tt__head"], role: "columnheader" }, [text(t)])),
      ...(spec.sharedLabel
        ? [element("span", { className: ["vk-tt__head", "vk-tt__head--shared"], role: "columnheader" }, [text(spec.sharedLabel)])]
        : []),
    ]
  );

  let sharedValue: string | undefined;
  const rows = spec.rows.map((row, s) => {
    const changed = row.shared !== undefined && row.shared !== sharedValue;
    if (row.shared !== undefined) sharedValue = row.shared;
    const cells: ElementContent[] = [
      element("span", { className: ["vk-tt__time"], role: "cell" }, [text(String(s + 1))]),
    ];
    spec.threads.forEach((_, t) => {
      cells.push(
        element(
          "span",
          { className: ["vk-tt__cell"], role: "cell" },
          t === row.thread
            ? [
                element(
                  "span",
                  { className: ["vk-tt__action"], ...(row.mark ? { "data-vk-mark": row.mark } : {}) },
                  [
                    element("span", { className: ["vk-tt__code"] }, [text(row.action)]),
                    ...(row.note ? [element("span", { className: ["vk-tt__note"] }, [text(row.note)])] : []),
                  ]
                ),
              ]
            : []
        )
      );
    });
    if (spec.sharedLabel) {
      cells.push(
        element(
          "span",
          { className: ["vk-tt__cell", "vk-tt__cell--shared"], role: "cell", ...(changed ? { "data-vk-changed": "" } : {}) },
          [element("span", { className: ["vk-tt__code"] }, [text(sharedValue ?? "")])]
        )
      );
    }
    return element(
      "div",
      {
        className: ["vk-tt__row"],
        role: "row",
        "data-vk-from": String(s),
        "data-vk-state": s === 0 ? "current" : "future",
      },
      cells
    );
  });

  return shell({
    kind: "thread-timeline",
    index,
    title: spec.title,
    intro: spec.intro,
    steps: spec.rows.length,
    body: [
      element("div", { className: ["vk-tt"] }, [
        element(
          "div",
          {
            className: ["vk-tt__grid"],
            role: "table",
            "aria-label": `${spec.threads.join(" and ")} over time`,
            style: `--vk-cols: ${columns}`,
          },
          [head, ...rows]
        ),
        captionList(spec.rows.map((r) => r.caption)),
      ]),
    ],
  });
}
