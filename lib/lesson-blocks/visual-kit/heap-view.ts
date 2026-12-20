import type { Element, ElementContent } from "hast";
import { element, text } from "../hast";
import {
  CAPTION_WORDS,
  MAX_STEPS,
  arrowHead,
  caption,
  javaBlock,
  panel,
  rect,
  round,
  shell,
  svg,
  svgText,
  textWidth,
  type Point,
} from "./chrome";
import { Reader, lineCount, parseJson } from "./read";

/**
 * Heap view: Java code with the line that just ran, the stack frames, the
 * heap, the class area (statics) and the String pool, one snapshot per step.
 *
 * Layout is computed once over the union of every step, so an object keeps
 * its place for the whole walk-through: new objects appear in a reserved
 * slot, re-pointed references redraw, and objects nothing can reach any more
 * turn grey automatically (reachability is computed, not authored).
 *
 * Values: "@id" is a reference to a heap object, JSON null is a null
 * reference, numbers and booleans print as they are, and any other string is
 * shown verbatim (write Java strings with their quotes: "\"Rex\"").
 */

type Value =
  | { kind: "ref"; id: string }
  | { kind: "null" }
  | { kind: "lit"; text: string };

type Row = { name: string; value: Value };
type Frame = { name: string; rows: Row[] };
type HeapObject = {
  id: string;
  cls: string;
  rows: Row[];
  pool: boolean;
};
type StaticBox = { cls: string; rows: Row[] };
type Step = {
  line: number;
  caption: string;
  frames: Frame[];
  heap: HeapObject[];
  statics: StaticBox[];
  out: string[];
  error?: string;
};
type HeapSpec = {
  title: string;
  intro?: string;
  code: string;
  steps: Step[];
};

/* --------------------------------------------------------------- parsing */

function readValue(
  reader: Reader,
  raw: unknown,
  at: string
): Value {
  if (raw === null) return { kind: "null" };
  if (typeof raw === "number" || typeof raw === "boolean") {
    return { kind: "lit", text: String(raw) };
  }
  if (typeof raw === "string") {
    if (raw.startsWith("@")) {
      const id = raw.slice(1);
      if (!/^[A-Za-z][\w-]*$/.test(id)) {
        reader.fail(at, `"${raw}" is not a valid reference (use @objectId)`);
      }
      return { kind: "ref", id };
    }
    const shown = reader.checkText(raw, at, { max: 24 });
    return { kind: "lit", text: shown ?? raw };
  }
  reader.fail(at, "must be @id, null, a number, a boolean or a string");
  return { kind: "lit", text: "?" };
}

function readRows(reader: Reader, raw: unknown, at: string): Row[] {
  const record = reader.record(raw, at);
  if (!record) return [];
  return Object.entries(record).map(([name, value]) => {
    if (!/^[\w$.[\]<>]+$/.test(name) || name.length > 18) {
      reader.fail(`${at}.${name}`, "names must be short Java identifiers (18 characters max)");
    }
    return { name, value: readValue(reader, value, `${at}.${name}`) };
  });
}

function parseHeapView(source: string): HeapSpec {
  const reader = new Reader();
  const root = reader.object(parseJson(source), "block", [
    "title",
    "intro",
    "code",
    "steps",
  ]);
  if (!root) {
    reader.done();
    throw new Error("unreachable");
  }

  const title = reader.text(root, "title", "block", { max: 80 });
  const intro = reader.text(root, "intro", "block", {
    optional: true,
    max: 200,
  });
  const code = reader.code(root, "code", "block", { maxLines: 25 }) ?? "";
  const lines = code ? lineCount(code) : 0;
  const classOf = new Map<string, string>();

  const steps = reader
    .array(root, "steps", "block", { min: 1, max: MAX_STEPS })
    .map((rawStep, s): Step => {
      const at = `steps[${s}]`;
      const step = reader.object(rawStep, at, [
        "line",
        "caption",
        "stack",
        "heap",
        "statics",
        "out",
        "error",
      ]);
      if (!step) {
        return { line: 1, caption: "", frames: [], heap: [], statics: [], out: [] };
      }

      const line = reader.integer(step, "line", at, { min: 1, max: Math.max(lines, 1) }) ?? 1;
      const captionText = reader.text(step, "caption", at, { maxWords: CAPTION_WORDS });

      const frames = reader
        .array(step, "stack", at, { min: 1, max: 4 })
        .map((rawFrame, f): Frame => {
          const fat = `${at}.stack[${f}]`;
          const frame = reader.object(rawFrame, fat, ["frame", "vars"]);
          if (!frame) return { name: "?", rows: [] };
          return {
            name: reader.text(frame, "frame", fat, { max: 28 }),
            rows: frame.vars === undefined ? [] : readRows(reader, frame.vars, `${fat}.vars`),
          };
        });

      const ids = new Set<string>();
      const heap = reader
        .array(step, "heap", at, { min: 0, max: 10, optional: true })
        .map((rawObject, o): HeapObject => {
          const oat = `${at}.heap[${o}]`;
          const object = reader.object(rawObject, oat, [
            "id",
            "class",
            "fields",
            "items",
            "pool",
          ]);
          if (!object) return { id: `?${o}`, cls: "?", rows: [], pool: false };
          const id = reader.text(object, "id", oat, { max: 24 });
          const cls = reader.text(object, "class", oat, { max: 24 });
          if (id && !/^[A-Za-z][\w-]*$/.test(id)) {
            reader.fail(`${oat}.id`, "must start with a letter and use letters, digits, - or _");
          }
          if (ids.has(id)) reader.fail(`${oat}.id`, `"${id}" appears twice in this step`);
          ids.add(id);
          const known = classOf.get(id);
          if (known && known !== cls) {
            reader.fail(`${oat}.class`, `"${id}" was a ${known} in an earlier step; an object never changes class`);
          }
          classOf.set(id, cls);

          let rows: Row[] = [];
          if (object.fields !== undefined && object.items !== undefined) {
            reader.fail(oat, "use fields or items, not both");
          } else if (object.items !== undefined) {
            rows = reader
              .array(object, "items", oat, { min: 0, max: 8 })
              .map((value, i) => ({
                name: `[${i}]`,
                value: readValue(reader, value, `${oat}.items[${i}]`),
              }));
          } else if (object.fields !== undefined) {
            rows = readRows(reader, object.fields, `${oat}.fields`);
          }
          return { id, cls, rows, pool: reader.boolean(object, "pool", oat) };
        });

      const statics = reader
        .array(step, "statics", at, { min: 0, max: 3, optional: true })
        .map((rawStatic, c): StaticBox => {
          const cat = `${at}.statics[${c}]`;
          const box = reader.object(rawStatic, cat, ["class", "fields"]);
          if (!box) return { cls: "?", rows: [] };
          return {
            cls: reader.text(box, "class", cat, { max: 22 }),
            rows: readRows(reader, box.fields, `${cat}.fields`),
          };
        });

      const out = reader
        .array(step, "out", at, { min: 0, max: 6, optional: true })
        .map((line, i) => reader.checkText(line, `${at}.out[${i}]`, { max: 72 }) ?? "");

      const error = reader.text(step, "error", at, { optional: true, max: 140 });

      // Every reference must land on an object that exists in this step.
      const check = (rows: Row[], where: string) => {
        rows.forEach((row) => {
          if (row.value.kind === "ref" && !ids.has(row.value.id)) {
            reader.fail(
              `${where}.${row.name}`,
              `points at "@${row.value.id}", which is not in this step's heap (have: ${[...ids].join(", ") || "nothing"})`
            );
          }
        });
      };
      frames.forEach((frame, f) => check(frame.rows, `${at}.stack[${f}]`));
      heap.forEach((object, o) => check(object.rows, `${at}.heap[${o}]`));
      statics.forEach((box, c) => check(box.rows, `${at}.statics[${c}]`));

      return { line, caption: captionText, frames, heap, statics, out, error };
    });

  reader.done();
  return { title, intro, code, steps };
}

/* ---------------------------------------------------------------- layout */

const SIZE = 13;
const HEAD = 26;
const ROW = 23;
const PAD = 10;
const NAME_GAP = 14;
const DOT_CELL = 16;
const VGAP = 12;
const TOP = 22;
const LOOP = 34;
const TAG = 9.5;

type Box = { x: number; y: number; w: number; h: number };

type Layout = {
  width: number;
  height: number;
  frameBoxes: Box[];
  staticBoxes: Map<string, Box>;
  staticsLabelY: number | null;
  objectBoxes: Map<string, Box>;
  poolRegion: Box | null;
  heapLabelX: number;
};

function valueWidth(value: Value): number {
  if (value.kind === "ref") return DOT_CELL;
  if (value.kind === "null") return textWidth("null", SIZE);
  return textWidth(value.text, SIZE);
}

function boxWidth(title: string, rowSets: Row[][]): number {
  let names = 0;
  let values = 0;
  rowSets.forEach((rows) =>
    rows.forEach((row) => {
      names = Math.max(names, textWidth(row.name, SIZE));
      values = Math.max(values, valueWidth(row.value));
    })
  );
  const rowsWidth = names > 0 ? PAD + names + NAME_GAP + values + PAD : 0;
  return Math.ceil(Math.max(textWidth(title, SIZE) + PAD * 2, rowsWidth, 76));
}

function boxHeight(rowCount: number): number {
  return HEAD + Math.max(rowCount, 1) * ROW + 4;
}

function nameColumn(rowSets: Row[][]): number {
  let names = 0;
  rowSets.forEach((rows) =>
    rows.forEach((row) => {
      names = Math.max(names, textWidth(row.name, SIZE));
    })
  );
  return names;
}

function rowCenter(box: Box, index: number): number {
  return box.y + HEAD + index * ROW + ROW / 2;
}

function dotPoint(box: Box, index: number): Point {
  return { x: box.x + box.w - PAD - 3, y: rowCenter(box, index) };
}

function layout(spec: HeapSpec, mode: "wide" | "tall"): Layout {
  const { steps } = spec;

  // Left column: frames by depth, then the class area.
  const frameRows = new Map<number, Row[][]>();
  const frameTitles = new Map<number, string[]>();
  const staticRows = new Map<string, Row[][]>();
  steps.forEach((step) => {
    step.frames.forEach((frame, i) => {
      frameRows.set(i, [...(frameRows.get(i) ?? []), frame.rows]);
      frameTitles.set(i, [...(frameTitles.get(i) ?? []), frame.name]);
    });
    step.statics.forEach((box) => {
      staticRows.set(box.cls, [...(staticRows.get(box.cls) ?? []), box.rows]);
    });
  });

  let leftWidth = 0;
  frameRows.forEach((rows, i) => {
    (frameTitles.get(i) ?? []).forEach((title) => {
      leftWidth = Math.max(leftWidth, boxWidth(title, rows));
    });
  });
  staticRows.forEach((rows, cls) => {
    leftWidth = Math.max(leftWidth, boxWidth(`${cls}.class`, rows));
  });

  let y = TOP;
  const frameBoxes: Box[] = [];
  [...frameRows.keys()].sort((a, b) => a - b).forEach((i) => {
    const rows = Math.max(...(frameRows.get(i) ?? [[]]).map((r) => r.length));
    const h = boxHeight(rows);
    frameBoxes[i] = { x: 0, y, w: leftWidth, h };
    y += h + VGAP;
  });

  let staticsLabelY: number | null = null;
  const staticBoxes = new Map<string, Box>();
  if (staticRows.size > 0) {
    y += 6;
    staticsLabelY = y + 10;
    y += TOP;
    staticRows.forEach((rows, cls) => {
      const h = boxHeight(Math.max(...rows.map((r) => r.length)));
      staticBoxes.set(cls, { x: 0, y, w: leftWidth, h });
      y += h + VGAP;
    });
  }
  const leftBottom = y - VGAP;

  // Heap objects: union over steps, levelled by distance from the roots.
  type Info = { cls: string; rows: Row[][]; first: number; order: number; pool: boolean };
  const objects = new Map<string, Info>();
  const edges = new Map<string, Set<string>>();
  const rooted = new Set<string>();
  steps.forEach((step, s) => {
    const addRoot = (rows: Row[]) =>
      rows.forEach((row) => {
        if (row.value.kind === "ref") rooted.add(row.value.id);
      });
    step.frames.forEach((frame) => addRoot(frame.rows));
    step.statics.forEach((box) => addRoot(box.rows));
    step.heap.forEach((object, o) => {
      const info = objects.get(object.id);
      if (info) info.rows.push(object.rows);
      else {
        objects.set(object.id, {
          cls: object.cls,
          rows: [object.rows],
          first: s,
          order: o,
          pool: object.pool,
        });
      }
      object.rows.forEach((row) => {
        if (row.value.kind !== "ref") return;
        const set = edges.get(object.id) ?? new Set<string>();
        set.add(row.value.id);
        edges.set(object.id, set);
      });
    });
  });

  const level = new Map<string, number>();
  const queue: string[] = [];
  objects.forEach((info, id) => {
    if (!info.pool && rooted.has(id)) {
      level.set(id, 0);
      queue.push(id);
    }
  });
  while (queue.length > 0) {
    const id = queue.shift() as string;
    (edges.get(id) ?? new Set()).forEach((target) => {
      const info = objects.get(target);
      if (!info || info.pool || level.has(target)) return;
      level.set(target, (level.get(id) ?? 0) + 1);
      queue.push(target);
    });
  }
  objects.forEach((info, id) => {
    if (!info.pool && !level.has(id)) level.set(id, 0);
  });

  const levels = Math.max(0, ...[...level.values()].map((l) => l + 1));
  const poolIds = [...objects.entries()]
    .filter(([, info]) => info.pool)
    .map(([id]) => id);

  // Column widths: every box in a column shares the widest width.
  const firstGap = mode === "wide" ? 64 : 46;
  const columnOf = (id: string): number => {
    const info = objects.get(id);
    if (info?.pool) return mode === "wide" ? levels : 0;
    return mode === "wide" ? level.get(id) ?? 0 : 0;
  };
  const columns = new Map<number, string[]>();
  objects.forEach((_, id) => {
    const c = columnOf(id);
    columns.set(c, [...(columns.get(c) ?? []), id]);
  });
  // An object that ever becomes unreachable needs room for its tag.
  const everLost = new Set<string>();
  steps.forEach((step) => {
    const alive = reachable(step);
    step.heap.forEach((object) => {
      if (!alive.has(object.id)) everLost.add(object.id);
    });
  });
  const columnWidth = new Map<number, number>();
  columns.forEach((ids, c) => {
    columnWidth.set(
      c,
      Math.max(
        ...ids.map((id) => {
          const info = objects.get(id) as Info;
          const base = boxWidth(info.cls, info.rows);
          return everLost.has(id)
            ? Math.max(base, Math.ceil(textWidth(info.cls, SIZE) + textWidth("unreachable", TAG) + PAD * 2 + 14))
            : base;
        })
      )
    );
  });
  const columnX = new Map<number, number>();
  let x = leftWidth + firstGap;
  [...columns.keys()].sort((a, b) => a - b).forEach((c) => {
    if (c > 0 && objects.get(columns.get(c)?.[0] ?? "")?.pool && mode === "wide") {
      x += 18;
    }
    columnX.set(c, x);
    x += (columnWidth.get(c) ?? 0) + 56;
  });

  // Rows within a column: sit level with the first thing that points here.
  const sourceY = new Map<string, number>();
  const note = (id: string, yy: number) => {
    sourceY.set(id, Math.min(sourceY.get(id) ?? Infinity, yy));
  };
  steps.forEach((step) => {
    step.frames.forEach((frame, i) =>
      frame.rows.forEach((row, r) => {
        if (row.value.kind === "ref") note(row.value.id, rowCenter(frameBoxes[i], r));
      })
    );
    step.statics.forEach((box) =>
      box.rows.forEach((row, r) => {
        const sb = staticBoxes.get(box.cls);
        if (sb && row.value.kind === "ref") note(row.value.id, rowCenter(sb, r));
      })
    );
  });

  const objectBoxes = new Map<string, Box>();
  const placeGroup = (ids: string[], c: number, startY: number): number => {
    const sorted = [...ids].sort((a, b) => {
      const ia = objects.get(a) as Info;
      const ib = objects.get(b) as Info;
      const da = sourceY.get(a) ?? Infinity;
      const db = sourceY.get(b) ?? Infinity;
      return da - db || ia.first - ib.first || ia.order - ib.order;
    });
    let bottom = startY;
    sorted.forEach((id) => {
      const info = objects.get(id) as Info;
      const h = boxHeight(Math.max(...info.rows.map((r) => r.length)));
      const desired = (sourceY.get(id) ?? bottom + HEAD / 2) - HEAD / 2;
      const top = Math.max(desired, bottom);
      const box = { x: columnX.get(c) ?? 0, y: top, w: columnWidth.get(c) ?? 0, h };
      objectBoxes.set(id, box);
      bottom = top + h + VGAP;
      // Objects this one points at want to sit beside the pointing row.
      steps.forEach((step) => {
        const object = step.heap.find((o) => o.id === id);
        object?.rows.forEach((row, r) => {
          if (row.value.kind === "ref") note(row.value.id, rowCenter(box, r));
        });
      });
    });
    return bottom;
  };

  let heapBottom = TOP;
  if (mode === "wide") {
    for (let c = 0; c < levels; c += 1) {
      const ids = (columns.get(c) ?? []).filter((id) => !objects.get(id)?.pool);
      heapBottom = Math.max(heapBottom, placeGroup(ids, c, TOP));
    }
  } else {
    let cursor = TOP;
    for (let l = 0; l < levels; l += 1) {
      const ids = [...objects.keys()].filter(
        (id) => !objects.get(id)?.pool && level.get(id) === l
      );
      cursor = placeGroup(ids, 0, cursor);
    }
    heapBottom = cursor;
  }

  let poolRegion: Box | null = null;
  if (poolIds.length > 0) {
    const c = columnOf(poolIds[0]);
    const startY = mode === "wide" ? TOP + 16 : heapBottom + 22;
    const bottom = placeGroup(poolIds, c, startY);
    const cx = columnX.get(c) ?? 0;
    const cw = columnWidth.get(c) ?? 0;
    poolRegion = {
      x: cx - 9,
      y: startY - 20,
      w: cw + 18,
      h: bottom - VGAP - startY + 30,
    };
    heapBottom = Math.max(heapBottom, poolRegion.y + poolRegion.h + VGAP);
  }

  // Width: rightmost box plus room for references that loop back.
  let right = leftWidth;
  objectBoxes.forEach((box) => {
    right = Math.max(right, box.x + box.w);
  });
  if (poolRegion) right = Math.max(right, poolRegion.x + poolRegion.w);
  const loops = needsLoopRoom(spec, objectBoxes, frameBoxes, staticBoxes);

  return {
    width: right + (loops ? LOOP + 8 : 4),
    height: Math.max(leftBottom, heapBottom - VGAP) + 6,
    frameBoxes,
    staticBoxes,
    staticsLabelY,
    objectBoxes,
    poolRegion,
    heapLabelX: leftWidth + firstGap,
  };
}

function needsLoopRoom(
  spec: HeapSpec,
  objectBoxes: Map<string, Box>,
  frameBoxes: Box[],
  staticBoxes: Map<string, Box>
): boolean {
  return spec.steps.some((step) =>
    sources(step, frameBoxes, staticBoxes, objectBoxes).some(({ from, target }) => {
      const box = objectBoxes.get(target);
      return box ? box.x <= from.x + 8 : false;
    })
  );
}

type Source = { key: string; from: Point; target: string; owner: string | null };

function sources(
  step: Step,
  frameBoxes: Box[],
  staticBoxes: Map<string, Box>,
  objectBoxes: Map<string, Box>
): Source[] {
  const list: Source[] = [];
  step.frames.forEach((frame, i) =>
    frame.rows.forEach((row, r) => {
      if (row.value.kind !== "ref") return;
      list.push({
        key: `f${i}:${frame.name}:${row.name}`,
        from: dotPoint(frameBoxes[i], r),
        target: row.value.id,
        owner: null,
      });
    })
  );
  step.statics.forEach((box) =>
    box.rows.forEach((row, r) => {
      const sb = staticBoxes.get(box.cls);
      if (!sb || row.value.kind !== "ref") return;
      list.push({
        key: `s:${box.cls}:${row.name}`,
        from: dotPoint(sb, r),
        target: row.value.id,
        owner: null,
      });
    })
  );
  step.heap.forEach((object) => {
    const ob = objectBoxes.get(object.id);
    if (!ob) return;
    object.rows.forEach((row, r) => {
      if (row.value.kind !== "ref") return;
      list.push({
        key: `o:${object.id}:${row.name}`,
        from: dotPoint(ob, r),
        target: row.value.id,
        owner: object.id,
      });
    });
  });
  return list;
}

/* --------------------------------------------------------------- semantics */

function reachable(step: Step): Set<string> {
  const seen = new Set<string>();
  const queue: string[] = [];
  const visit = (rows: Row[]) =>
    rows.forEach((row) => {
      if (row.value.kind === "ref" && !seen.has(row.value.id)) {
        seen.add(row.value.id);
        queue.push(row.value.id);
      }
    });
  step.frames.forEach((frame) => visit(frame.rows));
  step.statics.forEach((box) => visit(box.rows));
  step.heap.forEach((object) => {
    if (object.pool && !seen.has(object.id)) {
      seen.add(object.id);
      queue.push(object.id);
    }
  });
  while (queue.length > 0) {
    const id = queue.shift() as string;
    visit(step.heap.find((o) => o.id === id)?.rows ?? []);
  }
  return seen;
}

function sameValue(a: Value | undefined, b: Value): boolean {
  if (!a) return false;
  if (a.kind !== b.kind) return false;
  if (a.kind === "ref" && b.kind === "ref") return a.id === b.id;
  if (a.kind === "lit" && b.kind === "lit") return a.text === b.text;
  return true;
}

function describe(value: Value, step: Step): string {
  if (value.kind === "null") return "null";
  if (value.kind === "lit") return value.text;
  const target = step.heap.find((o) => o.id === value.id);
  return `points to ${target?.cls ?? "an object"} ${value.id}`;
}

function summary(step: Step, alive: Set<string>): string {
  const parts: string[] = [];
  step.frames.forEach((frame) => {
    const vars = frame.rows.map((row) => `${row.name} ${describe(row.value, step)}`);
    parts.push(`Frame ${frame.name}${vars.length ? `: ${vars.join(", ")}` : ", no variables"}.`);
  });
  step.statics.forEach((box) => {
    const vars = box.rows.map((row) => `${row.name} ${describe(row.value, step)}`);
    parts.push(`Static ${box.cls}: ${vars.join(", ")}.`);
  });
  step.heap.forEach((object) => {
    const fields = object.rows.map((row) => `${row.name} ${describe(row.value, step)}`);
    const state = alive.has(object.id) ? "" : " (unreachable)";
    parts.push(`${object.pool ? "Pooled " : ""}${object.cls} ${object.id}${state}${fields.length ? `: ${fields.join(", ")}` : ""}.`);
  });
  return parts.join(" ");
}

/* ------------------------------------------------------------- rendering */

function rowsGroup(
  box: Box,
  rows: Row[],
  nameCol: number,
  previous: Row[] | null,
  alive: boolean
): ElementContent[] {
  const out: ElementContent[] = [];
  rows.forEach((row, r) => {
    const before = previous?.find((p) => p.name === row.name);
    const changed = previous !== null && !sameValue(before?.value, row.value);
    const top = box.y + HEAD + r * ROW;
    const baseline = top + ROW / 2 + SIZE * 0.36;
    const children: ElementContent[] = [];
    if (changed && alive) {
      children.push(rect(box.x + 3, top + 1, box.w - 6, ROW - 2, "vk-mem__flash", 4));
    }
    children.push(svgText(box.x + PAD, baseline, row.name, "vk-mem__name"));
    const valueX = box.x + PAD + nameCol + NAME_GAP;
    if (row.value.kind === "ref") {
      const dot = dotPoint(box, r);
      children.push(
        element("circle", {
          cx: round(dot.x),
          cy: round(dot.y),
          r: 3.6,
          className: ["vk-mem__dot"],
        })
      );
    } else if (row.value.kind === "null") {
      children.push(svgText(valueX, baseline, "null", "vk-mem__null"));
    } else {
      children.push(svgText(valueX, baseline, row.value.text, "vk-mem__value"));
    }
    out.push(
      element(
        "g",
        {
          className: ["vk-mem__row"],
          ...(changed ? { "data-vk-change": "changed" } : {}),
        },
        children
      )
    );
  });
  return out;
}

function boxShape(
  box: Box,
  title: string,
  className: string,
  extra: Element["properties"],
  body: ElementContent[]
): Element {
  return element("g", { className: [className], ...extra }, [
    rect(box.x, box.y, box.w, box.h, "vk-mem__box", 7),
    element("path", {
      d: `M${round(box.x)} ${round(box.y + HEAD)}H${round(box.x + box.w)}`,
      className: ["vk-mem__rule"],
    }),
    svgText(box.x + PAD, box.y + HEAD / 2 + SIZE * 0.36, title, "vk-mem__title"),
    ...body,
  ]);
}

function referencePath(from: Point, box: Box): { d: string; tip: Point; c2: Point } {
  const enterY = box.y + HEAD / 2;
  if (box.x > from.x + 8) {
    const tip = { x: box.x - 1, y: enterY };
    const dx = Math.max(22, (tip.x - from.x) / 2);
    const c1 = { x: from.x + dx, y: from.y };
    const c2 = { x: tip.x - dx, y: tip.y };
    return {
      d: `M${round(from.x)} ${round(from.y)}C${round(c1.x)} ${round(c1.y)} ${round(c2.x)} ${round(c2.y)} ${round(tip.x)} ${round(tip.y)}`,
      tip,
      c2,
    };
  }
  // Same column or to the left: loop out to the right, come back in.
  const tip = { x: box.x + box.w + 1, y: enterY };
  const reach = Math.max(from.x, tip.x) + LOOP;
  const c1 = { x: reach, y: from.y };
  const c2 = { x: reach, y: tip.y };
  return {
    d: `M${round(from.x)} ${round(from.y)}C${round(c1.x)} ${round(c1.y)} ${round(c2.x)} ${round(c2.y)} ${round(tip.x)} ${round(tip.y)}`,
    tip,
    c2,
  };
}

function renderDiagram(
  spec: HeapSpec,
  mode: "wide" | "tall",
  geometry: Layout,
  s: number
): Element {
  const step = spec.steps[s];
  const prev = s > 0 ? spec.steps[s - 1] : null;
  const alive = reachable(step);
  const aliveBefore = prev ? reachable(prev) : null;
  const children: ElementContent[] = [];

  children.push(svgText(0, 12, "STACK", "vk-mem__label"));
  if (geometry.objectBoxes.size > 0) {
    children.push(svgText(geometry.heapLabelX, 12, "HEAP", "vk-mem__label"));
  }
  if (geometry.staticsLabelY !== null) {
    children.push(svgText(0, geometry.staticsLabelY, "CLASS AREA", "vk-mem__label"));
  }

  // Frames: the newest one is the one running.
  const allFrameRows = spec.steps.flatMap((st) => st.frames.map((f) => f.rows));
  const frameNameCol = nameColumn(allFrameRows.concat(spec.steps.flatMap((st) => st.statics.map((b) => b.rows))));
  step.frames.forEach((frame, i) => {
    const box = geometry.frameBoxes[i];
    const before = prev?.frames[i];
    const isNew = !before || before.name !== frame.name;
    children.push(
      boxShape(
        box,
        frame.name,
        "vk-mem__frame",
        {
          ...(i === step.frames.length - 1 ? { "data-vk-running": "" } : {}),
          ...(isNew && prev ? { "data-vk-change": "new" } : {}),
        },
        // A new frame or object appears as a whole; only edits flash.
        rowsGroup(box, frame.rows, frameNameCol, isNew || !before ? null : before.rows, true)
      )
    );
  });

  step.statics.forEach((staticBox) => {
    const box = geometry.staticBoxes.get(staticBox.cls);
    if (!box) return;
    const before = prev?.statics.find((b) => b.cls === staticBox.cls);
    children.push(
      boxShape(
        box,
        `${staticBox.cls}.class`,
        "vk-mem__static",
        before || !prev ? {} : { "data-vk-change": "new" },
        rowsGroup(box, staticBox.rows, frameNameCol, before ? before.rows : null, true)
      )
    );
  });

  if (geometry.poolRegion && step.heap.some((o) => o.pool)) {
    const region = geometry.poolRegion;
    children.push(
      rect(region.x, region.y, region.w, region.h, "vk-mem__pool", 10),
      svgText(region.x + 9, region.y + 13, "STRING POOL", "vk-mem__label")
    );
  }

  step.heap.forEach((object) => {
    const box = geometry.objectBoxes.get(object.id);
    if (!box) return;
    const before = prev?.heap.find((o) => o.id === object.id);
    const isAlive = alive.has(object.id);
    const lostNow = !isAlive && (!aliveBefore || aliveBefore.has(object.id)) && Boolean(prev) && Boolean(before);
    const info = spec.steps.flatMap((st) => st.heap.filter((o) => o.id === object.id).map((o) => o.rows));
    const extra: Element["properties"] = {
      "data-vk-object": object.id,
      ...(before || !prev ? {} : { "data-vk-change": "new" }),
      ...(isAlive ? {} : { "data-vk-reach": lostNow ? "lost-now" : "lost" }),
    };
    const body = rowsGroup(box, object.rows, nameColumn(info), before ? before.rows : null, isAlive);
    if (!isAlive) {
      body.push(svgText(box.x + box.w - PAD, box.y + HEAD / 2 + SIZE * 0.36, "unreachable", "vk-mem__tag", "end"));
    }
    children.push(boxShape(box, object.cls, "vk-mem__obj", extra, body));
  });

  const prevTargets = new Map<string, string>();
  if (prev) {
    sources(prev, geometry.frameBoxes, geometry.staticBoxes, geometry.objectBoxes).forEach(
      (source) => prevTargets.set(source.key, source.target)
    );
  }
  sources(step, geometry.frameBoxes, geometry.staticBoxes, geometry.objectBoxes).forEach(
    (source) => {
      const box = geometry.objectBoxes.get(source.target);
      if (!box) return;
      const { d, tip, c2 } = referencePath(source.from, box);
      const isNew = Boolean(prev) && prevTargets.get(source.key) !== source.target;
      const dead = source.owner !== null && !alive.has(source.owner);
      children.push(
        element(
          "g",
          {
            className: ["vk-mem__ref"],
            ...(isNew ? { "data-vk-change": "new" } : {}),
            ...(dead ? { "data-vk-reach": "lost" } : {}),
          },
          [
            element("path", { d, pathLength: 1, className: ["vk-mem__line"] }),
            arrowHead(tip, c2, "vk-mem__head"),
          ]
        )
      );
    }
  );

  const drawing = svg(
    geometry.width,
    geometry.height,
    `vk-mem vk-mem--${mode}`,
    summary(step, alive),
    children
  );
  (drawing.properties as Record<string, unknown>)["data-vk-variant"] =
    mode === "wide" ? "wide" : "narrow";
  return drawing;
}

function consoleBlock(spec: HeapSpec, s: number): Element | null {
  if (!spec.steps.some((step) => step.out.length > 0 || step.error)) return null;
  const lines: ElementContent[] = [];
  spec.steps.slice(0, s + 1).forEach((step, i) => {
    const fresh = i === s;
    step.out.forEach((line) =>
      lines.push(
        element(
          "span",
          {
            className: ["vk-console__line"],
            ...(fresh ? { "data-vk-change": "new" } : {}),
          },
          [text(line)]
        )
      )
    );
    if (step.error) {
      lines.push(
        element(
          "span",
          {
            className: ["vk-console__line", "vk-console__line--error"],
            ...(fresh ? { "data-vk-change": "new" } : {}),
          },
          [text(step.error)]
        )
      );
    }
  });
  return element("div", { className: ["vk-console"] }, [
    element("span", { className: ["vk-console__label"] }, [text("Console")]),
    lines.length > 0
      ? element("samp", { className: ["vk-console__out"] }, lines)
      : element("samp", { className: ["vk-console__out", "vk-console__out--empty"] }, [
          text("nothing printed yet"),
        ]),
  ]);
}

export function heapView(source: string, index: number): Element {
  const spec = parseHeapView(source);
  const wide = layout(spec, "wide");
  const tall = layout(spec, "tall");

  const panels = spec.steps.map((step, s) => {
    const parts: ElementContent[] = [
      element("div", { className: ["vk-heap__diagram"] }, [
        renderDiagram(spec, "wide", wide, s),
        renderDiagram(spec, "tall", tall, s),
      ]),
    ];
    const console = consoleBlock(spec, s);
    if (console) parts.push(console);
    parts.push(caption(s, step.caption, `Line ${step.line}`));
    return panel(s, "vk-heap__step", parts, { "data-vk-line": String(step.line) });
  });

  return shell({
    kind: "heap-view",
    index,
    title: spec.title,
    intro: spec.intro,
    steps: spec.steps.length,
    body: [
      element("div", { className: ["vk-heap"] }, [
        element("div", { className: ["vk-heap__code"] }, [
          javaBlock(spec.code, "showLineNumbers"),
        ]),
        element(
          "div",
          {
            className: ["vk-heap__steps", "vk__stack"],
            "data-vk-fit": "",
            "data-vk-wide": String(Math.ceil(wide.width)),
          },
          panels
        ),
      ]),
    ],
  });
}
