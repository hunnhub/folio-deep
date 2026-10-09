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
  type Point,
} from "./chrome";
import { Reader, parseJson } from "./read";

/**
 * State machine: states on an author-chosen grid, transitions as arrows
 * labelled with the event that fires them. Each step lights the current state
 * and the transition just taken. A pair of opposite transitions bows apart so
 * both stay readable; a self-transition loops over the top of its state.
 */

type State = { id: string; label: string; col: number; row: number };
type Transition = { from: string; to: string; label: string; labelAt: number };
type Step = { state: string; via?: string; caption: string };
type MachineSpec = {
  title: string;
  intro?: string;
  states: State[];
  initial?: string;
  transitions: Transition[];
  steps: Step[];
};

const key = (t: { from: string; to: string }) => `${t.from}->${t.to}`;

function parseMachine(source: string): MachineSpec {
  const reader = new Reader();
  const root = reader.object(parseJson(source), "block", [
    "title",
    "intro",
    "states",
    "initial",
    "transitions",
    "steps",
  ]);
  if (!root) {
    reader.done();
    throw new Error("unreachable");
  }
  const title = reader.text(root, "title", "block", { max: 80 });
  const intro = reader.text(root, "intro", "block", { optional: true, max: 200 });
  const cells = new Set<string>();
  const states = reader.array(root, "states", "block", { min: 2, max: 8 }).map((raw, i): State => {
    const at = `states[${i}]`;
    const st = reader.object(raw, at, ["id", "label", "at"]);
    if (!st) return { id: "?", label: "?", col: 0, row: 0 };
    let col = 0;
    let row = 0;
    if (
      Array.isArray(st.at) &&
      st.at.length === 2 &&
      st.at.every((n) => Number.isInteger(n) && n >= 0 && n <= 3)
    ) {
      [col, row] = st.at as [number, number];
    } else {
      reader.fail(`${at}.at`, "must be [column, row], each 0 to 3");
    }
    if (cells.has(`${col},${row}`)) reader.fail(`${at}.at`, "another state already sits in this cell");
    cells.add(`${col},${row}`);
    return {
      id: reader.text(st, "id", at, { max: 20 }),
      label: reader.text(st, "label", at, { max: 18 }),
      col,
      row,
    };
  });
  const ids = new Set(states.map((s) => s.id));
  const initial = reader.text(root, "initial", "block", { optional: true, max: 20 });
  if (initial && !ids.has(initial)) reader.fail("block.initial", `"${initial}" is not a state`);

  const transitions = reader
    .array(root, "transitions", "block", { min: 1, max: 12 })
    .map((raw, i): Transition => {
      const at = `transitions[${i}]`;
      const t = reader.object(raw, at, ["from", "to", "label", "labelAt"]);
      if (!t) return { from: "", to: "", label: "", labelAt: 0.5 };
      const from = reader.text(t, "from", at, { max: 20 });
      const to = reader.text(t, "to", at, { max: 20 });
      if (from && !ids.has(from)) reader.fail(`${at}.from`, `"${from}" is not a state`);
      if (to && !ids.has(to)) reader.fail(`${at}.to`, `"${to}" is not a state`);
      let labelAt = 0.5;
      if (t.labelAt !== undefined) {
        if (typeof t.labelAt === "number" && t.labelAt >= 0.2 && t.labelAt <= 0.8) labelAt = t.labelAt;
        else reader.fail(`${at}.labelAt`, "must be a number from 0.2 (near from) to 0.8 (near to)");
      }
      return { from, to, label: reader.text(t, "label", at, { max: 24 }), labelAt };
    });
  const keys = new Set(transitions.map(key));
  if (keys.size !== transitions.length) reader.fail("transitions", "the same from->to pair appears twice; merge the labels");

  const steps = reader.array(root, "steps", "block", { min: 1, max: MAX_STEPS }).map((raw, s): Step => {
    const at = `steps[${s}]`;
    const step = reader.object(raw, at, ["state", "via", "caption"]);
    if (!step) return { state: "", caption: "" };
    const state = reader.text(step, "state", at, { max: 20 });
    if (state && !ids.has(state)) reader.fail(`${at}.state`, `"${state}" is not a state`);
    const via = reader.text(step, "via", at, { optional: true, max: 44 });
    if (via) {
      if (!keys.has(via)) reader.fail(`${at}.via`, `"${via}" is not a transition (write it "from->to")`);
      else if (!via.endsWith(`->${state}`)) reader.fail(`${at}.via`, `"${via}" does not end in ${state}`);
    }
    return { state, via, caption: reader.text(step, "caption", at, { maxWords: CAPTION_WORDS }) };
  });

  reader.done();
  return { title, intro, states, initial, transitions, steps };
}

const SIZE = 12.5;
const CELL_W = 210;
const CELL_H = 132;
const BOX_H = 38;
// Room above the first row for self-transition loops and their labels.
const TOP = 56;

type Box = { x: number; y: number; w: number; h: number; cx: number; cy: number };

/** Where the ray from the box centre towards `toward` leaves the box. */
function exitPoint(box: Box, toward: Point): Point {
  const dx = toward.x - box.cx;
  const dy = toward.y - box.cy;
  const sx = dx === 0 ? Infinity : (box.w / 2) / Math.abs(dx);
  const sy = dy === 0 ? Infinity : (box.h / 2) / Math.abs(dy);
  const t = Math.min(sx, sy);
  return { x: box.cx + dx * t, y: box.cy + dy * t };
}

type Route = { start: Point; end: Point; control: Point; bow: number };

/** A quadratic arrow between two states, bowed sideways by `bow`. */
function curve(a: Box, b: Box, normal: Point, bow: number): Route {
  const control = {
    x: (a.cx + b.cx) / 2 + normal.x * bow,
    y: (a.cy + b.cy) / 2 + normal.y * bow,
  };
  const start = exitPoint(a, bow === 0 ? { x: b.cx, y: b.cy } : control);
  const end = exitPoint(b, bow === 0 ? { x: a.cx, y: a.cy } : control);
  const straight = bow === 0 ? { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 } : control;
  return { start, end, control: straight, bow };
}

function pointAt(route: Route, t: number): Point {
  return {
    x: (1 - t) ** 2 * route.start.x + 2 * (1 - t) * t * route.control.x + t ** 2 * route.end.x,
    y: (1 - t) ** 2 * route.start.y + 2 * (1 - t) * t * route.control.y + t ** 2 * route.end.y,
  };
}

/** Does the arrow pass through (or brush) a state it does not connect? */
function crosses(route: Route, box: Box): boolean {
  const pad = 10;
  for (let i = 1; i < 20; i += 1) {
    const { x, y } = pointAt(route, i / 20);
    if (x > box.x - pad && x < box.x + box.w + pad && y > box.y - pad && y < box.y + box.h + pad) {
      return true;
    }
  }
  return false;
}

export function stateMachine(source: string, index: number): Element {
  const spec = parseMachine(source);
  const leftPad = spec.initial ? 34 : 8;
  const boxes = new Map<string, Box>();
  spec.states.forEach((st) => {
    const w = Math.max(textWidth(st.label, SIZE) + 34, 92);
    const cx = leftPad + st.col * CELL_W + CELL_W / 2;
    const cy = TOP + st.row * CELL_H + BOX_H / 2;
    boxes.set(st.id, { x: cx - w / 2, y: cy - BOX_H / 2, w, h: BOX_H, cx, cy });
  });
  const width = leftPad + (Math.max(...spec.states.map((s) => s.col)) + 1) * CELL_W + 8;
  const height = TOP + Math.max(...spec.states.map((s) => s.row)) * CELL_H + BOX_H + 36;

  const lit = (match: (step: Step) => boolean) =>
    spec.steps.flatMap((step, s) => (match(step) ? [s] : []));
  const stepAttrs = (on: number[]): Element["properties"] =>
    on.length > 0
      ? { "data-vk-on": on.join(" "), ...(on.includes(0) ? { "data-vk-lit": "" } : {}) }
      : {};

  const keys = new Set(spec.transitions.map(key));
  const layers: ElementContent[] = [];
  const centres = [...boxes.values()];
  const centre = {
    x: centres.reduce((sum, b) => sum + b.cx, 0) / centres.length,
    y: centres.reduce((sum, b) => sum + b.cy, 0) / centres.length,
  };

  spec.transitions.forEach((t) => {
    const a = boxes.get(t.from) as Box;
    const b = boxes.get(t.to) as Box;
    const parts: ElementContent[] = [];
    if (t.from === t.to) {
      const x1 = a.cx - 14;
      const x2 = a.cx + 14;
      const top = a.y;
      parts.push(
        element("path", {
          d: `M${round(x1)} ${round(top)}C${round(x1 - 10)} ${round(top - 40)} ${round(x2 + 10)} ${round(top - 40)} ${round(x2)} ${round(top - 1)}`,
          className: ["vk-sm__line"],
        }),
        arrowHead({ x: x2, y: top - 1 }, { x: x2 + 6, y: top - 20 }, "vk-sm__tip", 8),
        svgText(a.cx, top - 36, t.label, "vk-sm__label", "middle")
      );
    } else {
      const paired = keys.has(`${t.to}->${t.from}`);
      const dx = b.cx - a.cx;
      const dy = b.cy - a.cy;
      const length = Math.hypot(dx, dy) || 1;
      const normal = { x: -dy / length, y: dx / length };
      const others = [...boxes.entries()]
        .filter(([id]) => id !== t.from && id !== t.to)
        .map(([, box]) => box);

      // A pair of opposite arrows bows apart; an arrow that would cross a
      // state bows around it. Try the smallest bow that is clear.
      const attempts = paired ? [26, 56, 86] : [0, 56, -56, 86, -86];
      let route = curve(a, b, normal, attempts[0]);
      for (const bow of attempts) {
        const candidate = curve(a, b, normal, bow);
        if (!others.some((box) => crosses(candidate, box))) {
          route = candidate;
          break;
        }
      }

      // Labels sit on the outside: on the bow side, or away from the centre.
      const mid = pointAt(route, t.labelAt);
      let side =
        route.bow !== 0
          ? Math.sign(route.bow)
          : (mid.x - centre.x) * normal.x + (mid.y - centre.y) * normal.y >= 0
            ? 1
            : -1;
      if (side === 0) side = 1;
      const out = { x: normal.x * side, y: normal.y * side };
      const at = { x: mid.x + out.x * 9, y: mid.y + out.y * 9 };
      const vertical = Math.abs(out.y) >= Math.abs(out.x);
      parts.push(
        element("path", {
          d: `M${round(route.start.x)} ${round(route.start.y)}Q${round(route.control.x)} ${round(route.control.y)} ${round(route.end.x)} ${round(route.end.y)}`,
          className: ["vk-sm__line"],
        }),
        arrowHead(route.end, route.control, "vk-sm__tip", 8),
        vertical
          ? svgText(at.x, out.y < 0 ? at.y - 2 : at.y + 10, t.label, "vk-sm__label", "middle")
          : svgText(at.x + (out.x > 0 ? 2 : -2), at.y + 4, t.label, "vk-sm__label", out.x > 0 ? "start" : "end")
      );
    }
    layers.push(
      element(
        "g",
        { className: ["vk-sm__edge"], ...stepAttrs(lit((step) => step.via === key(t))) },
        parts
      )
    );
  });

  if (spec.initial) {
    const box = boxes.get(spec.initial) as Box;
    const dot = { x: box.x - 24, y: box.cy };
    layers.push(
      element("g", { className: ["vk-sm__start"] }, [
        element("circle", { cx: round(dot.x), cy: round(dot.y), r: 5, className: ["vk-sm__dot"] }),
        element("path", { d: `M${round(dot.x + 5)} ${round(dot.y)}H${round(box.x - 1)}`, className: ["vk-sm__line"] }),
        arrowHead({ x: box.x - 1, y: box.cy }, dot, "vk-sm__tip", 7),
      ])
    );
  }

  spec.states.forEach((st) => {
    const box = boxes.get(st.id) as Box;
    layers.push(
      element(
        "g",
        { className: ["vk-sm__state"], ...stepAttrs(lit((step) => step.state === st.id)) },
        [
          rect(box.x, box.y, box.w, box.h, "vk-sm__box", 19),
          svgText(box.cx, box.cy + 4.5, st.label, "vk-sm__name", "middle"),
        ]
      )
    );
  });

  const description = spec.transitions
    .map((t) => {
      const from = spec.states.find((s) => s.id === t.from)?.label;
      const to = spec.states.find((s) => s.id === t.to)?.label;
      return `${from} to ${to} on ${t.label}`;
    })
    .join("; ");

  return shell({
    kind: "state-machine",
    index,
    title: spec.title,
    intro: spec.intro,
    steps: spec.steps.length,
    body: [
      element("div", { className: ["vk-sm"] }, [
        element(
          "div",
          { className: ["vk-scroll"], style: `--vk-w: ${Math.ceil(width)}` },
          [svg(width, height, "vk-sm__svg", `State machine. ${description}.`, layers)]
        ),
        captionList(spec.steps.map((s) => s.caption)),
      ]),
    ],
  });
}
