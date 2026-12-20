import type { Element, ElementContent } from "hast";
import { element } from "../hast";
import {
  CAPTION_WORDS,
  MAX_STEPS,
  arrowHead,
  captionList,
  rect,
  round,
  shell,
  svg,
  svgText,
  textWidth,
} from "./chrome";
import { Reader, parseJson } from "./read";

/**
 * Sequence view: objects as lifelines, calls and returns appearing one step
 * at a time. Calls are solid with a filled head, returns dashed with an open
 * head, a call to yourself loops back, and `create` draws the new object's
 * box where it is born. One drawing; steps reveal it.
 */

type Participant = { id: string; label: string };
type Message = {
  from: string;
  to: string;
  label: string;
  kind: "call" | "return" | "create";
};
type Step = { messages: Message[]; caption: string };
type SequenceSpec = {
  title: string;
  intro?: string;
  participants: Participant[];
  steps: Step[];
};

function parseSequence(source: string): SequenceSpec {
  const reader = new Reader();
  const root = reader.object(parseJson(source), "block", ["title", "intro", "participants", "steps"]);
  if (!root) {
    reader.done();
    throw new Error("unreachable");
  }
  const title = reader.text(root, "title", "block", { max: 80 });
  const intro = reader.text(root, "intro", "block", { optional: true, max: 200 });
  const participants = reader
    .array(root, "participants", "block", { min: 2, max: 5 })
    .map((raw, i): Participant => {
      const at = `participants[${i}]`;
      const p = reader.object(raw, at, ["id", "label"]);
      if (!p) return { id: "?", label: "?" };
      return { id: reader.text(p, "id", at, { max: 20 }), label: reader.text(p, "label", at, { max: 20 }) };
    });
  const ids = new Set(participants.map((p) => p.id));
  if (ids.size !== participants.length) reader.fail("participants", "two participants share an id");

  const created = new Set<string>();
  const steps = reader.array(root, "steps", "block", { min: 1, max: MAX_STEPS }).map((raw, s): Step => {
    const at = `steps[${s}]`;
    const step = reader.object(raw, at, ["messages", "caption"]);
    if (!step) return { messages: [], caption: "" };
    const messages = reader.array(step, "messages", at, { min: 1, max: 4 }).map((rawMessage, m): Message => {
      const mat = `${at}.messages[${m}]`;
      const message = reader.object(rawMessage, mat, ["from", "to", "label", "return", "create"]);
      if (!message) return { from: "", to: "", label: "", kind: "call" };
      const from = reader.text(message, "from", mat, { max: 20 });
      const to = reader.text(message, "to", mat, { max: 20 });
      if (from && !ids.has(from)) reader.fail(`${mat}.from`, `"${from}" is not a participant`);
      if (to && !ids.has(to)) reader.fail(`${mat}.to`, `"${to}" is not a participant`);
      const isReturn = reader.boolean(message, "return", mat);
      const isCreate = reader.boolean(message, "create", mat);
      if (isReturn && isCreate) reader.fail(mat, "a message cannot be both a return and a create");
      if (isCreate) {
        if (created.has(to)) reader.fail(`${mat}.create`, `"${to}" is created twice`);
        if (from === to) reader.fail(`${mat}.create`, "an object cannot create itself");
        created.add(to);
      }
      return {
        from,
        to,
        label: reader.text(message, "label", mat, { max: 28 }),
        kind: isCreate ? "create" : isReturn ? "return" : "call",
      };
    });
    return { messages, caption: reader.text(step, "caption", at, { maxWords: CAPTION_WORDS }) };
  });

  reader.done();
  return { title, intro, participants, steps };
}

const SIZE = 12.5;
const HEAD_H = 30;
const ROW = 38;
const SELF_ROW = 48;

export function sequenceView(source: string, index: number): Element {
  const spec = parseSequence(source);
  const { participants, steps } = spec;
  const col = new Map(participants.map((p, i) => [p.id, i]));
  const headW = participants.map((p) => Math.max(textWidth(p.label, SIZE) + 26, 84));

  // Lifeline spacing: wide enough for the heads and every label between them.
  const gaps = participants.slice(1).map((_, i) => Math.max(headW[i] / 2 + headW[i + 1] / 2 + 26, 112));
  let rightPad = headW[headW.length - 1] / 2;
  steps.forEach((step) =>
    step.messages.forEach((m) => {
      const a = col.get(m.from) ?? 0;
      const b = col.get(m.to) ?? 0;
      const need = textWidth(m.label, SIZE) + 30;
      if (a === b) {
        if (a < gaps.length) gaps[a] = Math.max(gaps[a], need + 30);
        else rightPad = Math.max(rightPad, need + 34);
        return;
      }
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      const span = gaps.slice(lo, hi).reduce((sum, g) => sum + g, 0);
      if (span < need) {
        const extra = (need - span) / (hi - lo);
        for (let k = lo; k < hi; k += 1) gaps[k] += extra;
      }
    })
  );
  const centers: number[] = [headW[0] / 2 + 4];
  gaps.forEach((g, i) => centers.push(centers[i] + g));

  // Rows.
  const rows: { message: Message; step: number; y: number }[] = [];
  let y = HEAD_H + 34;
  steps.forEach((step, s) =>
    step.messages.forEach((message) => {
      const self = message.from === message.to;
      rows.push({ message, step: s, y });
      y += self ? SELF_ROW : ROW;
    })
  );
  const bottom = y - 6;
  const width = centers[centers.length - 1] + rightPad + 6;

  const createdAt = new Map<string, { y: number; step: number }>();
  rows.forEach((row) => {
    if (row.message.kind === "create") createdAt.set(row.message.to, { y: row.y, step: row.step });
  });

  const layers: ElementContent[] = [];
  participants.forEach((p, i) => {
    const birth = createdAt.get(p.id);
    const top = birth ? birth.y - HEAD_H / 2 : 0;
    const x = centers[i];
    layers.push(
      element(
        "g",
        {
          className: ["vk-seq__actor"],
          ...(birth
            ? { "data-vk-from": String(birth.step), "data-vk-state": birth.step === 0 ? "current" : "future" }
            : {}),
        },
        [
          element("path", {
            d: `M${round(x)} ${round(top + HEAD_H)}V${round(bottom)}`,
            className: ["vk-seq__life"],
          }),
          rect(x - headW[i] / 2, top, headW[i], HEAD_H, "vk-seq__head", 6),
          svgText(x, top + HEAD_H / 2 + 4.5, p.label, "vk-seq__name", "middle"),
        ]
      )
    );
  });

  rows.forEach(({ message, step, y: rowY }) => {
    const a = centers[col.get(message.from) ?? 0];
    let b = centers[col.get(message.to) ?? 0];
    const parts: ElementContent[] = [];
    const dashed = message.kind === "return";
    if (message.from === message.to) {
      const d = `M${round(a)} ${round(rowY)}h34v18h-32`;
      parts.push(
        element("path", { d, pathLength: 1, className: ["vk-seq__line", ...(dashed ? ["vk-seq__line--dashed"] : [])] }),
        arrowHead({ x: a + 2, y: rowY + 18 }, { x: a + 30, y: rowY + 18 }, "vk-seq__tip", 7),
        svgText(a + 42, rowY + 13, message.label, "vk-seq__label")
      );
    } else {
      const rightward = b > a;
      if (message.kind === "create") {
        const target = col.get(message.to) ?? 0;
        b = rightward ? b - headW[target] / 2 : b + headW[target] / 2;
      }
      const tipX = rightward ? b - 1 : b + 1;
      parts.push(
        element("path", {
          d: `M${round(a)} ${round(rowY)}H${round(tipX)}`,
          pathLength: 1,
          className: ["vk-seq__line", ...(dashed ? ["vk-seq__line--dashed"] : [])],
        })
      );
      if (dashed) {
        const back = rightward ? -8 : 8;
        parts.push(
          element("polyline", {
            points: `${round(tipX + back)},${round(rowY - 5)} ${round(tipX)},${round(rowY)} ${round(tipX + back)},${round(rowY + 5)}`,
            className: ["vk-seq__open"],
          })
        );
      } else {
        parts.push(arrowHead({ x: tipX, y: rowY }, { x: a, y: rowY }, "vk-seq__tip", 8));
      }
      parts.push(svgText((a + b) / 2, rowY - 7, message.label, "vk-seq__label", "middle"));
    }
    layers.push(
      element(
        "g",
        {
          className: ["vk-seq__msg"],
          "data-vk-kind": message.kind,
          "data-vk-from": String(step),
          "data-vk-state": step === 0 ? "current" : "future",
        },
        parts
      )
    );
  });

  const description = rows
    .map(({ message }) => {
      const from = participants.find((p) => p.id === message.from)?.label;
      const to = participants.find((p) => p.id === message.to)?.label;
      return message.kind === "return"
        ? `${to} gets ${message.label} back from ${from}`
        : `${from} ${message.kind === "create" ? "creates" : "calls"} ${to}: ${message.label}`;
    })
    .join(". ");

  return shell({
    kind: "sequence-view",
    index,
    title: spec.title,
    intro: spec.intro,
    steps: steps.length,
    body: [
      element("div", { className: ["vk-seq"] }, [
        element(
          "div",
          { className: ["vk-scroll"], style: `--vk-w: ${Math.ceil(width)}` },
          [svg(width, bottom + 4, "vk-seq__svg", `Sequence. ${description}.`, layers)]
        ),
        captionList(steps.map((s) => s.caption)),
      ]),
    ],
  });
}
