import type { Element, ElementContent } from "hast";
import { element, text } from "../hast";
import {
  CAPTION_WORDS,
  MAX_STEPS,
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
 * Class diagram: UML boxes on an author-chosen grid, with the six relationship
 * arrows drawn the way UML defines them. Positions are set by the author
 * (`at: [column, row]`) because automatic layout is where diagrams turn to
 * mush; routing is automatic and orthogonal.
 *
 * Phones get a twin with name-only boxes plus the members as a list, so
 * nothing has to shrink below a readable size.
 *
 * Optional steps reveal types one group at a time and light up the parts the
 * caption talks about.
 */

const KINDS = ["class", "abstract", "interface", "enum", "record"] as const;
const RELATIONS = [
  "extends",
  "implements",
  "association",
  "aggregation",
  "composition",
  "dependency",
] as const;

type Kind = (typeof KINDS)[number];
type RelationType = (typeof RELATIONS)[number];

type TypeBox = {
  name: string;
  kind: Kind;
  col: number;
  row: number;
  fields: string[];
  methods: string[];
};
type Relation = {
  from: string;
  to: string;
  type: RelationType;
  label?: string;
  ends?: [string, string];
};
type Pack = { name: string; types: string[] };
type Step = { show: Set<string>; focus: string[]; caption: string };
type DiagramSpec = {
  title: string;
  intro?: string;
  types: TypeBox[];
  relations: Relation[];
  packages: Pack[];
  steps: Step[];
};

const relationKey = (r: Relation) => `${r.from}->${r.to}`;
/** Picks one of two relations between the same pair: "Milk->Coffee:implements". */
const typedKey = (r: Relation) => `${relationKey(r)}:${r.type}`;
const pairKey = (r: Relation) => [r.from, r.to].sort().join("\u0000");
const isInheritance = (r: Relation) => r.type === "extends" || r.type === "implements";

function parseDiagram(source: string): DiagramSpec {
  const reader = new Reader();
  const root = reader.object(parseJson(source), "block", [
    "title",
    "intro",
    "types",
    "relations",
    "packages",
    "steps",
  ]);
  if (!root) {
    reader.done();
    throw new Error("unreachable");
  }
  const title = reader.text(root, "title", "block", { max: 80 });
  const intro = reader.text(root, "intro", "block", { optional: true, max: 200 });

  const cells = new Map<string, string>();
  const types = reader.array(root, "types", "block", { min: 1, max: 9 }).map((raw, i): TypeBox => {
    const at = `types[${i}]`;
    const box = reader.object(raw, at, ["name", "kind", "at", "members"]);
    if (!box) return { name: "?", kind: "class", col: 0, row: 0, fields: [], methods: [] };
    const name = reader.text(box, "name", at, { max: 26 });
    const kind = reader.oneOf(box, "kind", at, KINDS, "class");
    let col = 0;
    let row = 0;
    const position = box.at;
    if (
      Array.isArray(position) &&
      position.length === 2 &&
      position.every((n) => Number.isInteger(n) && n >= 0 && n <= 3)
    ) {
      [col, row] = position as [number, number];
    } else {
      reader.fail(`${at}.at`, "must be [column, row], each 0 to 3");
    }
    const cell = `${col},${row}`;
    if (cells.has(cell)) reader.fail(`${at}.at`, `cell ${cell} is already taken by ${cells.get(cell)}`);
    cells.set(cell, name);
    const members = reader
      .array(box, "members", at, { min: 0, max: 7, optional: true })
      .map((m, j) => reader.checkText(m, `${at}.members[${j}]`, { max: 38 }) ?? "");
    return {
      name,
      kind,
      col,
      row,
      fields: members.filter((m) => !m.includes("(")),
      methods: members.filter((m) => m.includes("(")),
    };
  });
  const names = new Set(types.map((t) => t.name));
  if (names.size !== types.length) reader.fail("types", "two types share a name");

  const relations = reader
    .array(root, "relations", "block", { min: 0, max: 12, optional: true })
    .map((raw, i): Relation => {
      const at = `relations[${i}]`;
      const rel = reader.object(raw, at, ["from", "to", "type", "label", "ends"]);
      if (!rel) return { from: "", to: "", type: "association" };
      const from = reader.text(rel, "from", at, { max: 26 });
      const to = reader.text(rel, "to", at, { max: 26 });
      if (from && !names.has(from)) reader.fail(`${at}.from`, `"${from}" is not one of the types`);
      if (to && !names.has(to)) reader.fail(`${at}.to`, `"${to}" is not one of the types`);
      if (from === to) reader.fail(at, "a type cannot relate to itself here");
      let ends: [string, string] | undefined;
      if (rel.ends !== undefined) {
        if (
          Array.isArray(rel.ends) &&
          rel.ends.length === 2 &&
          rel.ends.every((e) => typeof e === "string" && e.length <= 6)
        ) {
          ends = rel.ends as [string, string];
        } else {
          reader.fail(`${at}.ends`, 'must be two short multiplicities, e.g. ["1", "*"]');
        }
      }
      return {
        from,
        to,
        type: reader.oneOf(rel, "type", at, RELATIONS),
        label: reader.text(rel, "label", at, { optional: true, max: 22 }),
        ends,
      };
    });

  const packages = reader
    .array(root, "packages", "block", { min: 0, max: 3, optional: true })
    .map((raw, i): Pack => {
      const at = `packages[${i}]`;
      const pack = reader.object(raw, at, ["name", "types"]);
      if (!pack) return { name: "?", types: [] };
      const members = reader
        .array(pack, "types", at, { min: 1, max: 9 })
        .map((t, j) => {
          const name = reader.checkText(t, `${at}.types[${j}]`) ?? "";
          if (!names.has(name)) reader.fail(`${at}.types[${j}]`, `"${name}" is not one of the types`);
          return name;
        });
      return { name: reader.text(pack, "name", at, { max: 32 }), types: members };
    });

  // One pair of types may carry two relations (a decorator implements Coffee
  // and holds a Coffee); they draw as two arrows. A third, an exact repeat or
  // two inheritance arrows between one pair is a mistake.
  const byPair = new Map<string, number[]>();
  relations.forEach((r, i) => {
    if (!r.from || !r.to || r.from === r.to) return;
    const earlier = byPair.get(pairKey(r)) ?? [];
    const repeat = earlier.find((j) => typedKey(relations[j]) === typedKey(r));
    if (repeat !== undefined) {
      reader.fail(`relations[${i}]`, `repeats relations[${repeat}]`);
    } else if (earlier.length >= 2) {
      reader.fail(`relations[${i}]`, `"${r.from}" and "${r.to}" already have two relations; two is the most one pair can show clearly`);
    } else if (isInheritance(r) && earlier.some((j) => isInheritance(relations[j]))) {
      reader.fail(`relations[${i}]`, `"${r.from}" and "${r.to}" already have an extends or implements arrow between them`);
    }
    byPair.set(pairKey(r), [...earlier, i]);
  });

  const keys = new Set([...relations.map(relationKey), ...relations.map(typedKey)]);
  let shown = new Set(names);
  const steps = reader
    .array(root, "steps", "block", { min: 0, max: MAX_STEPS, optional: true })
    .map((raw, s): Step => {
      const at = `steps[${s}]`;
      const step = reader.object(raw, at, ["show", "focus", "caption"]);
      if (!step) return { show: shown, focus: [], caption: "" };
      if (step.show !== undefined) {
        shown = new Set(
          reader.array(step, "show", at, { min: 1, max: 9 }).map((t, j) => {
            const name = reader.checkText(t, `${at}.show[${j}]`) ?? "";
            if (!names.has(name)) reader.fail(`${at}.show[${j}]`, `"${name}" is not one of the types`);
            return name;
          })
        );
      }
      const focus = reader
        .array(step, "focus", at, { min: 0, max: 6, optional: true })
        .map((f, j) => {
          const target = reader.checkText(f, `${at}.focus[${j}]`) ?? "";
          if (!names.has(target) && !keys.has(target)) {
            reader.fail(
              `${at}.focus[${j}]`,
              `"${target}" is neither a type nor a relation written "From->To" (or "From->To:type" for one of two)`
            );
          }
          return target;
        });
      return {
        show: shown,
        focus,
        caption: reader.text(step, "caption", at, { maxWords: CAPTION_WORDS }),
      };
    });
  if (steps.length > 0) {
    const ever = new Set(steps.flatMap((s) => [...s.show]));
    types.forEach((t) => {
      if (!ever.has(t.name)) reader.fail("steps", `"${t.name}" is never shown by any step`);
    });
  }

  reader.done();
  return { title, intro, types, relations, packages, steps };
}

/* ---------------------------------------------------------------- layout */

const NAME = 13.5;
const MEMBER = 12;
const STEREO = 10.5;
const PAD = 12;
const LINE = 19;

type Placed = TypeBox & { x: number; y: number; w: number; h: number };

const STEREOTYPE: Partial<Record<Kind, string>> = {
  interface: "«interface»",
  abstract: "«abstract»",
  enum: "«enumeration»",
  record: "«record»",
};

function headHeight(kind: Kind): number {
  return STEREOTYPE[kind] ? 42 : 30;
}

function boxSize(t: TypeBox, compact: boolean): { w: number; h: number } {
  const stereo = STEREOTYPE[t.kind];
  let w = Math.max(textWidth(t.name, NAME), stereo ? textWidth(stereo, STEREO) : 0);
  let h = headHeight(t.kind);
  if (!compact) {
    [...t.fields, ...t.methods].forEach((m) => {
      w = Math.max(w, textWidth(m, MEMBER));
    });
    if (t.fields.length > 0) h += t.fields.length * LINE + 10;
    if (t.methods.length > 0) h += t.methods.length * LINE + 10;
  }
  return { w: Math.ceil(w + PAD * 2), h };
}

type Bounds = { minX: number; minY: number; maxX: number; maxY: number };

type Geometry = {
  placed: Map<string, Placed>;
  bounds: Bounds;
  width: number;
  height: number;
  shift: Point;
  /** Centre of the empty gap just above each row / left of each column. */
  gapAboveRow: Map<number, number>;
  gapLeftOfCol: Map<number, number>;
};

function place(spec: DiagramSpec, compact: boolean): Geometry {
  const colGap = compact ? 60 : 84;
  const rowGap = compact ? 62 : 70;
  const colWidth = new Map<number, number>();
  const rowHeight = new Map<number, number>();
  spec.types.forEach((t) => {
    const { w, h } = boxSize(t, compact);
    colWidth.set(t.col, Math.max(colWidth.get(t.col) ?? 0, w));
    rowHeight.set(t.row, Math.max(rowHeight.get(t.row) ?? 0, h));
  });
  const colX = new Map<number, number>();
  let x = 0;
  for (let c = 0; c <= Math.max(...colWidth.keys()); c += 1) {
    colX.set(c, x);
    x += (colWidth.get(c) ?? 0) + (colWidth.has(c) ? colGap : 0);
  }
  const rowY = new Map<number, number>();
  let y = 0;
  for (let r = 0; r <= Math.max(...rowHeight.keys()); r += 1) {
    rowY.set(r, y);
    y += (rowHeight.get(r) ?? 0) + (rowHeight.has(r) ? rowGap : 0);
  }
  const placed = new Map<string, Placed>();
  spec.types.forEach((t) => {
    const { w, h } = boxSize(t, compact);
    const cw = colWidth.get(t.col) ?? w;
    placed.set(t.name, {
      ...t,
      x: (colX.get(t.col) ?? 0) + (cw - w) / 2,
      y: rowY.get(t.row) ?? 0,
      w,
      h,
    });
  });

  // Room for package frames and labels around everything.
  let minX = 0;
  let minY = 0;
  let maxX = 0;
  let maxY = 0;
  placed.forEach((b) => {
    maxX = Math.max(maxX, b.x + b.w);
    maxY = Math.max(maxY, b.y + b.h);
  });
  spec.packages.forEach((p) => {
    const frame = packageFrame(p, placed);
    if (!frame) return;
    minX = Math.min(minX, frame.x);
    minY = Math.min(minY, frame.y);
    maxX = Math.max(maxX, frame.x + frame.w);
    maxY = Math.max(maxY, frame.y + frame.h);
  });
  // Elbows run through the middle of the gaps, so they never cut a box.
  const gapAboveRow = new Map<number, number>();
  rowY.forEach((top, r) => {
    const above = [...placed.values()].filter((b) => b.row < r);
    const bottom = above.length > 0 ? Math.max(...above.map((b) => b.y + b.h)) : top - rowGap;
    gapAboveRow.set(r, (bottom + top) / 2);
  });
  const gapLeftOfCol = new Map<number, number>();
  colX.forEach((left, c) => {
    const before = [...placed.values()].filter((b) => b.col < c);
    const right = before.length ? Math.max(...before.map((b) => b.x + b.w)) : left - colGap;
    gapLeftOfCol.set(c, (right + left) / 2);
  });

  return {
    placed,
    ...framed({ minX, minY, maxX, maxY }),
    gapAboveRow,
    gapLeftOfCol,
  };
}

const MARGIN = 14;

function framed(bounds: Bounds): Pick<Geometry, "bounds" | "width" | "height" | "shift"> {
  const { minX, minY, maxX, maxY } = bounds;
  return {
    bounds,
    width: maxX - minX + MARGIN * 2,
    height: maxY - minY + MARGIN * 2,
    shift: { x: MARGIN - minX, y: MARGIN - minY },
  };
}

function packageFrame(
  pack: Pack,
  placed: Map<string, Placed>
): { x: number; y: number; w: number; h: number } | null {
  const boxes = pack.types.map((t) => placed.get(t)).filter((b): b is Placed => Boolean(b));
  if (boxes.length === 0) return null;
  const x = Math.min(...boxes.map((b) => b.x)) - 14;
  const y = Math.min(...boxes.map((b) => b.y)) - 30;
  const right = Math.max(...boxes.map((b) => b.x + b.w)) + 14;
  const bottom = Math.max(...boxes.map((b) => b.y + b.h)) + 14;
  return { x, y, w: right - x, h: bottom - y };
}

type Side = "top" | "bottom" | "left" | "right";

function sides(a: Placed, b: Placed): [Side, Side] {
  if (b.row < a.row) return ["top", "bottom"];
  if (b.row > a.row) return ["bottom", "top"];
  return b.col > a.col ? ["right", "left"] : ["left", "right"];
}

function port(box: Placed, side: Side, slot: number, slots: number): Point {
  const t = slots <= 1 ? 0.5 : (slot + 1) / (slots + 1);
  if (side === "top") return { x: box.x + box.w * t, y: box.y };
  if (side === "bottom") return { x: box.x + box.w * t, y: box.y + box.h };
  if (side === "left") return { x: box.x, y: box.y + box.h * t };
  return { x: box.x + box.w, y: box.y + box.h * t };
}

type Route = {
  relation: Relation;
  points: Point[];
  /**
   * Only on the two edges of a pair: the side of the line, as a sign on
   * across(direction), where its label and multiplicities sit clear of its twin.
   */
  outer?: 1 | -1;
};

/** How far apart the two edges of a pair run. */
const TWIN_GAP = 18;

/**
 * Two relations between the same pair of types. The inheritance one (or the
 * first written) routes as usual; the second runs beside it when the boxes
 * share a row or column. When they sit diagonally it goes `around`: up or
 * down from `rise`, beside the first edge's end, then into `enter`'s facing
 * side through empty cells, so it never runs along the first edge's elbow.
 */
type Twin = {
  primary: Relation;
  secondary: Relation;
  around?: { rise: Placed; enter: Placed; side: Side; away: 1 | -1 };
};

function twins(spec: DiagramSpec, placed: Map<string, Placed>): Twin[] {
  const byPair = new Map<string, Relation[]>();
  spec.relations.forEach((r) => {
    byPair.set(pairKey(r), [...(byPair.get(pairKey(r)) ?? []), r]);
  });
  const taken = new Set(spec.types.map((t) => `${t.col},${t.row}`));
  const free = (cells: number[][]) => cells.every(([c, r]) => !taken.has(`${c},${r}`));
  const span = (from: number, to: number) =>
    Array.from({ length: Math.max(to - from + 1, 0) }, (_, i) => from + i);

  return [...byPair.values()].flatMap((pair): Twin[] => {
    if (pair.length !== 2) return [];
    const primary = pair.find(isInheritance) ?? pair[0];
    const secondary = pair[0] === primary ? pair[1] : pair[0];
    const a = placed.get(primary.from);
    const b = placed.get(primary.to);
    if (!a || !b || a.row === b.row || a.col === b.col) return [{ primary, secondary }];
    const [upper, lower] = a.row < b.row ? [a, b] : [b, a];
    const right = lower.col > upper.col;
    const [left, far] = right ? [upper.col, lower.col] : [lower.col, upper.col];
    const across = span(left + 1, far - 1);
    // Up the lower box's outer side and into the upper box from the side...
    if (free([...span(upper.row, lower.row - 1).map((r) => [lower.col, r]), ...across.map((c) => [c, upper.row])])) {
      return [{ primary, secondary, around: { rise: lower, enter: upper, side: right ? "right" : "left", away: right ? 1 : -1 } }];
    }
    // ...or down from the upper box and into the lower one from the side.
    if (free([...span(upper.row + 1, lower.row).map((r) => [upper.col, r]), ...across.map((c) => [c, lower.row])])) {
      return [{ primary, secondary, around: { rise: upper, enter: lower, side: right ? "left" : "right", away: right ? -1 : 1 } }];
    }
    return [{ primary, secondary }];
  });
}

/** The same orthogonal path moved `by` to one side (along across(direction)). */
function offset(points: Point[], by: number): Point[] {
  const shifts = points.slice(1).map((p, i) => {
    const n = across(unit(points[i], p));
    return { x: n.x * by, y: n.y * by };
  });
  // Neighbouring runs are at right angles, so a corner moves by both shifts.
  return points.map((p, i) => {
    const before = shifts[i - 1] ?? { x: 0, y: 0 };
    const after = shifts[i] ?? { x: 0, y: 0 };
    return { x: p.x + before.x + after.x, y: p.y + before.y + after.y };
  });
}

function routes(spec: DiagramSpec, geometry: Geometry): Route[] {
  const { placed } = geometry;
  const pairs = twins(spec, placed);
  const twinOf = new Map(pairs.map((t) => [t.secondary, t]));
  // Inheritance arrows share the centre of their side, which merges siblings
  // into one UML tree; everything else gets its own slot on the side.
  const slotsUsed = new Map<string, Relation[]>();
  const use = (box: string, side: Side, r: Relation) => {
    const key = `${box}:${side}`;
    slotsUsed.set(key, [...(slotsUsed.get(key) ?? []), r]);
  };
  spec.relations.forEach((r) => {
    const a = placed.get(r.from);
    const b = placed.get(r.to);
    const twin = twinOf.get(r);
    if (twin) {
      // A second edge beside the first rides on the first one's slots; one
      // that goes around takes a slot on the side it enters.
      if (twin.around) use(twin.around.enter.name, twin.around.side, r);
      return;
    }
    if (!a || !b || isInheritance(r)) return;
    const [sa, sb] = sides(a, b);
    use(r.from, sa, r);
    use(r.to, sb, r);
  });
  const slotOf = (box: string, side: Side, r: Relation): [number, number] => {
    const list = slotsUsed.get(`${box}:${side}`) ?? [];
    const sorted = [...list].sort((p, q) => {
      const other = (rel: Relation) => placed.get(rel.from === box ? rel.to : rel.from) as Placed;
      const horizontal = side === "top" || side === "bottom";
      const order = horizontal ? other(p).x - other(q).x : other(p).y - other(q).y;
      // Two edges coming around into one side nest: the farther one enters
      // higher, so it passes over the nearer one's corner instead of crossing it.
      if (order === 0 && twinOf.get(p)?.around && twinOf.get(q)?.around) {
        const here = placed.get(box) as Placed;
        return Math.abs(other(q).x - here.x) - Math.abs(other(p).x - here.x);
      }
      return order;
    });
    return [sorted.indexOf(r), sorted.length];
  };

  const around = (twin: Twin, first: Route): Route => {
    const { rise, enter, side, away } = twin.around as NonNullable<Twin["around"]>;
    const r = twin.secondary;
    const last = first.points.length - 1;
    const beside = twin.primary.from === rise.name ? first.points[0] : first.points[last];
    const gap = Math.min(TWIN_GAP, rise.w / 2 - 8);
    const x = Math.min(Math.max(beside.x + away * gap, rise.x + 8), rise.x + rise.w - 8);
    const y = rise.row > enter.row ? rise.y : rise.y + rise.h;
    const entry = port(enter, side, ...slotOf(enter.name, side, r));
    const points = [{ x, y }, { x, y: entry.y }, entry];
    if (r.from !== rise.name) points.reverse();
    // Labels go on the outside of the corner, away from the first edge.
    const turn = dot(unit(points[1], points[2]), across(unit(points[0], points[1])));
    return { relation: r, points, outer: turn > 0 ? -1 : 1 };
  };

  const sideBySide = (twin: Twin, first: Route): [Route, Route] => {
    const a = placed.get(twin.primary.from) as Placed;
    const b = placed.get(twin.primary.to) as Placed;
    const reversed = twin.secondary.from !== twin.primary.from;
    // The side of each edge that faces away from its twin, as `outer` wants it.
    const facing = (points: Point[], away: Point): 1 | -1 =>
      dot(across(unit(points[0], points[1])), away) > 0 ? 1 : -1;
    if (a.row === b.row) {
      // One row: two straight lines across the gap, centred on the height
      // both boxes share, even when the boxes differ in height.
      const shared = Math.min(a.h, b.h);
      const gap = Math.min(TWIN_GAP, shared - 12);
      const y = a.y + shared / 2;
      const [x1, x2] = b.col > a.col ? [a.x + a.w, b.x] : [a.x, b.x + b.w];
      const upper = [{ x: x1, y: y - gap / 2 }, { x: x2, y: y - gap / 2 }];
      const lower = [{ x: x1, y: y + gap / 2 }, { x: x2, y: y + gap / 2 }];
      if (reversed) lower.reverse();
      return [
        { relation: twin.primary, points: upper, outer: facing(upper, { x: 0, y: -1 }) },
        { relation: twin.secondary, points: lower, outer: facing(lower, { x: 0, y: 1 }) },
      ];
    }
    // One column, or a diagonal with no free corner: the first edge leaves
    // vertically, and shifts are on screen x. n.x turns them into shifts
    // along across(direction).
    const n = across(unit(first.points[0], first.points[1]));
    let shiftFirst = 0;
    let shiftSecond: number;
    if (isInheritance(twin.primary)) {
      // The inheritance edge keeps the centre, where it merges with its
      // siblings; the twin goes on the side with fewer of them to cross.
      const gap = Math.min(TWIN_GAP, Math.min(a.w, b.w) / 2 - 8);
      const parentSide = sides(a, b)[1];
      const siblings = spec.relations
        .filter((r) => r !== twin.primary && isInheritance(r) && r.to === twin.primary.to)
        .map((r) => placed.get(r.from))
        .filter((s): s is Placed => Boolean(s) && sides(s as Placed, b)[1] === parentSide);
      const centre = a.x + a.w / 2;
      const rightOf = siblings.filter((s) => s.x + s.w / 2 > centre).length;
      const leftOf = siblings.filter((s) => s.x + s.w / 2 < centre).length;
      shiftSecond = (rightOf > leftOf ? -1 : 1) * gap;
    } else {
      const gap = Math.min(TWIN_GAP, Math.min(a.w, b.w) - 12);
      shiftFirst = -gap / 2;
      shiftSecond = gap / 2;
    }
    const away = { x: Math.sign(shiftSecond), y: 0 };
    const one = shiftFirst === 0 ? first.points : offset(first.points, shiftFirst * n.x);
    const two = offset(first.points, shiftSecond * n.x);
    if (reversed) two.reverse();
    return [
      { relation: twin.primary, points: one, outer: facing(one, { x: -away.x, y: 0 }) },
      { relation: twin.secondary, points: two, outer: facing(two, away) },
    ];
  };

  const routed = new Map<Relation, Route>();
  spec.relations.forEach((r) => {
    if (twinOf.has(r)) return;
    const route = orthogonal(r);
    if (route) routed.set(r, route);
  });
  pairs.forEach((twin) => {
    const first = routed.get(twin.primary);
    if (!first) return;
    const [one, two] = twin.around ? [first, around(twin, first)] : sideBySide(twin, first);
    routed.set(twin.primary, one);
    routed.set(twin.secondary, two);
  });
  return spec.relations.flatMap((r) => {
    const route = routed.get(r);
    return route ? [route] : [];
  });

  function orthogonal(r: Relation): Route | null {
    const a = placed.get(r.from);
    const b = placed.get(r.to);
    if (!a || !b) return null;
    const [sa, sb] = sides(a, b);
    const p1 = isInheritance(r) ? port(a, sa, 0, 1) : port(a, sa, ...slotOf(r.from, sa, r));
    const p2 = isInheritance(r) ? port(b, sb, 0, 1) : port(b, sb, ...slotOf(r.to, sb, r));
    let points: Point[];
    if (sa === "top" || sa === "bottom") {
      // The gap above whichever box is lower. Siblings in one row share it,
      // which is what merges inheritance arrows into a single UML tree.
      const lower = a.row > b.row ? a : b;
      const midY = geometry.gapAboveRow.get(lower.row) ?? (p1.y + p2.y) / 2;
      points =
        Math.abs(p1.x - p2.x) < 1
          ? [p1, p2]
          : [p1, { x: p1.x, y: midY }, { x: p2.x, y: midY }, p2];
    } else {
      const rightmost = a.col > b.col ? a : b;
      const midX = geometry.gapLeftOfCol.get(rightmost.col) ?? (p1.x + p2.x) / 2;
      points =
        Math.abs(p1.y - p2.y) < 1
          ? [p1, p2]
          : [p1, { x: midX, y: p1.y }, { x: midX, y: p2.y }, p2];
    }
    return { relation: r, points };
  }
}

/* ------------------------------------------------------------- rendering */

function unit(from: Point, to: Point): Point {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  return { x: dx / length, y: dy / length };
}

function along(p: Point, u: Point, d: number): Point {
  return { x: p.x + u.x * d, y: p.y + u.y * d };
}

function across(u: Point): Point {
  return { x: -u.y, y: u.x };
}

function dot(u: Point, v: Point): number {
  return u.x * v.x + u.y * v.y;
}

type Spot = { x: number; y: number; value: string; className: string; anchor: "start" | "middle" | "end" };

/** Roughly where a label or multiplicity's ink falls (11px text). */
function spotBox(spot: Spot): Bounds {
  const w = textWidth(spot.value, 11);
  const minX = spot.anchor === "start" ? spot.x : spot.anchor === "end" ? spot.x - w : spot.x - w / 2;
  return { minX, minY: spot.y - 9, maxX: minX + w, maxY: spot.y + 3 };
}

/** The label and multiplicities of one edge, placed beside its line. */
function edgeTexts(route: Route): Spot[] {
  const { relation: r, points } = route;
  const spots: Spot[] = [];
  const last = points.length - 1;
  let lift = 0;
  if (r.label && route.outer) {
    // One of a pair: beside the middle run of a dog-leg, the cross run of an
    // L, or the whole of a straight line, on the side away from its twin.
    const i = points.length === 4 ? 1 : points.length === 3 && Math.abs(points[0].y - points[1].y) > 1 ? 1 : 0;
    const [a, b] = [points[i], points[i + 1]];
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const n = across(unit(a, b));
    const side = { x: n.x * route.outer, y: n.y * route.outer };
    lift = Math.abs(side.x) > 0.5 ? 0 : side.y < 0 ? -14 : 14;
    spots.push(
      Math.abs(side.x) > 0.5
        ? { x: mid.x + 7 * side.x, y: mid.y + 4, value: r.label, className: "vk-cd__label", anchor: side.x > 0 ? "start" : "end" }
        : { x: mid.x, y: side.y < 0 ? mid.y - 6 : mid.y + 14, value: r.label, className: "vk-cd__label", anchor: "middle" }
    );
  } else if (r.label) {
    const mid =
      points.length === 4
        ? {
            x: (points[1].x + points[2].x) / 2,
            y: (points[1].y + points[2].y) / 2,
          }
        : {
            x: (points[0].x + points[1].x) / 2,
            y: (points[0].y + points[1].y) / 2,
          };
    const vertical = Math.abs(points[0].x - points[last].x) < 1;
    spots.push({
      x: mid.x + (vertical ? 7 : 0),
      y: mid.y - (vertical ? 0 : 6),
      value: r.label,
      className: "vk-cd__label",
      anchor: vertical ? "start" : "middle",
    });
  }
  if (r.ends) {
    const [fromEnd, toEnd] = r.ends;
    const label = (p: Point, u: Point, value: string, back: boolean): Spot => {
      if (route.outer) {
        // Anchored on the outer side, so "0..1" clears a diamond or arrowhead.
        const q = along(p, u, back ? -16 : 16);
        const n = across(u);
        const side = { x: n.x * route.outer, y: n.y * route.outer };
        return Math.abs(side.x) > 0.5
          ? { x: q.x + 10 * side.x, y: q.y + 4, value, className: "vk-cd__mult", anchor: side.x > 0 ? "start" : "end" }
          : { x: q.x, y: side.y < 0 ? q.y - 9 : q.y + 17, value, className: "vk-cd__mult", anchor: "middle" };
      }
      const q = along(along(p, u, back ? -16 : 16), across(u), 9);
      return { x: q.x, y: q.y + 4, value, className: "vk-cd__mult", anchor: "middle" };
    };
    spots.push(
      label(points[0], unit(points[0], points[1]), fromEnd, false),
      label(points[last], unit(points[last - 1], points[last]), toEnd, true)
    );
  }
  // A twin's label on a short run would sit on its multiplicities, so it
  // moves one line further out.
  if (lift !== 0 && spots.length === 3) {
    const l = spotBox(spots[0]);
    const clash = spots.slice(1).map(spotBox).some(
      (m) => m.minX < l.maxX + 3 && l.minX < m.maxX + 3 && m.minY < l.maxY + 2 && l.minY < m.maxY + 2
    );
    if (clash) spots[0] = { ...spots[0], y: spots[0].y + lift };
  }
  return spots;
}

function pointsAttr(points: Point[]): string {
  return points.map((p) => `${round(p.x)},${round(p.y)}`).join(" ");
}

function edge(route: Route, steps: number[], on: number[]): Element {
  const { relation: r } = route;
  const points = route.points.map((p) => ({ ...p }));
  const last = points.length - 1;
  const inbound = unit(points[last - 1], points[last]);
  const outbound = unit(points[1], points[0]);
  const parts: ElementContent[] = [];

  // Markers sit on the line's end; the line stops at the marker's base.
  if (r.type === "extends" || r.type === "implements") {
    const tip = points[last];
    const base = along(tip, inbound, -12);
    const n = across(inbound);
    parts.push(
      element("polygon", {
        points: pointsAttr([tip, along(base, n, 7), along(base, n, -7)]),
        className: ["vk-cd__hollow"],
      })
    );
    points[last] = base;
  } else if (r.type === "association" || r.type === "dependency") {
    const tip = points[last];
    const base = along(tip, inbound, -10);
    const n = across(inbound);
    parts.push(
      element("polyline", {
        points: pointsAttr([along(base, n, 6), tip, along(base, n, -6)]),
        className: ["vk-cd__open"],
      })
    );
  }
  if (r.type === "aggregation" || r.type === "composition") {
    const tip = points[0];
    const far = along(tip, outbound, -18);
    const mid = along(tip, outbound, -9);
    const n = across(outbound);
    parts.push(
      element("polygon", {
        points: pointsAttr([tip, along(mid, n, 6), far, along(mid, n, -6)]),
        className: [r.type === "composition" ? "vk-cd__filled" : "vk-cd__hollow"],
      })
    );
    points[0] = far;
  }

  const d = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${round(p.x)} ${round(p.y)}`)
    .join("");
  parts.unshift(
    element("path", {
      d,
      className: [
        "vk-cd__line",
        ...(r.type === "implements" || r.type === "dependency" ? ["vk-cd__line--dashed"] : []),
      ],
    })
  );

  edgeTexts(route).forEach((spot) => {
    parts.push(svgText(spot.x, spot.y, spot.value, spot.className, spot.anchor));
  });

  return element(
    "g",
    {
      className: ["vk-cd__edge"],
      "data-vk-rel": r.type,
      ...stepAttrs(steps, on),
    },
    parts
  );
}

function stepAttrs(from: number[], on: number[]): Element["properties"] {
  if (from.length === 0) return {};
  const first = from[0];
  return {
    "data-vk-from": String(first),
    "data-vk-state": first === 0 ? "current" : "future",
    ...(on.length > 0 ? { "data-vk-on": on.join(" ") } : {}),
    ...(on.includes(0) ? { "data-vk-lit": "" } : {}),
  };
}

function typeBox(box: Placed, compact: boolean, from: number[], on: number[]): Element {
  const parts: ElementContent[] = [
    rect(box.x, box.y, box.w, box.h, "vk-cd__box", 6),
  ];
  const stereo = STEREOTYPE[box.kind];
  const head = headHeight(box.kind);
  if (stereo) {
    parts.push(svgText(box.x + box.w / 2, box.y + 16, stereo, "vk-cd__stereo", "middle"));
  }
  parts.push(
    svgText(box.x + box.w / 2, box.y + head - 11, box.name, "vk-cd__name", "middle")
  );
  if (!compact) {
    let y = box.y + head;
    const compartment = (lines: string[]) => {
      if (lines.length === 0) return;
      parts.push(
        element("path", {
          d: `M${round(box.x)} ${round(y)}H${round(box.x + box.w)}`,
          className: ["vk-cd__rule"],
        })
      );
      lines.forEach((line, i) => {
        const isStatic = /\bstatic\b/.test(line);
        const isAbstract = /\babstract\b/.test(line);
        const shown = line.replace(/\b(static|abstract)\s+/g, "");
        parts.push(
          svgText(box.x + PAD, y + 19 + i * LINE, shown, "vk-cd__member", "start", {
            ...(isStatic ? { "text-decoration": "underline" } : {}),
            ...(isAbstract ? { "font-style": "italic" } : {}),
          })
        );
      });
      y += lines.length * LINE + 10;
    };
    compartment(box.fields);
    compartment(box.methods);
  }
  return element(
    "g",
    {
      className: ["vk-cd__type"],
      "data-vk-kind": box.kind,
      ...stepAttrs(from, on),
    },
    parts
  );
}

function drawing(spec: DiagramSpec, compact: boolean): Element {
  let geometry = place(spec, compact);
  const { placed } = geometry;
  const edges = routes(spec, geometry);
  // A pair's labels sit on the outer side of each edge, which can be past the
  // last box; the canvas grows to keep them in view.
  const outside = edges
    .filter((route) => route.outer)
    .flatMap(edgeTexts)
    .map(spotBox)
    .reduce(
      (b, ink) => ({
        minX: Math.min(b.minX, ink.minX - 2),
        minY: Math.min(b.minY, ink.minY - 2),
        maxX: Math.max(b.maxX, ink.maxX + 2),
        maxY: Math.max(b.maxY, ink.maxY + 2),
      }),
      geometry.bounds
    );
  if (outside !== geometry.bounds) geometry = { ...geometry, ...framed(outside) };
  const firstShown = new Map<string, number>();
  spec.steps.forEach((step, s) => {
    step.show.forEach((name) => {
      if (!firstShown.has(name)) firstShown.set(name, s);
    });
  });
  const lit = (key: string) =>
    spec.steps.flatMap((step, s) => (step.focus.includes(key) ? [s] : []));
  const fromOf = (name: string) => (spec.steps.length > 0 ? [firstShown.get(name) ?? 0] : []);

  const layers: ElementContent[] = [];
  spec.packages.forEach((pack) => {
    const frame = packageFrame(pack, placed);
    if (!frame) return;
    const first = spec.steps.length > 0 ? Math.min(...pack.types.map((t) => firstShown.get(t) ?? 0)) : null;
    layers.push(
      element(
        "g",
        {
          className: ["vk-cd__package"],
          ...(first === null ? {} : stepAttrs([first], [])),
        },
        [
          rect(frame.x, frame.y, frame.w, frame.h, "vk-cd__package-frame", 10),
          svgText(frame.x + 12, frame.y + 17, pack.name, "vk-cd__package-name"),
        ]
      )
    );
  });
  edges.forEach((route) => {
    const from = spec.steps.length > 0
      ? [Math.max(firstShown.get(route.relation.from) ?? 0, firstShown.get(route.relation.to) ?? 0)]
      : [];
    const on = new Set([...lit(relationKey(route.relation)), ...lit(typedKey(route.relation))]);
    layers.push(edge(route, from, [...on].sort((p, q) => p - q)));
  });
  placed.forEach((box) => {
    layers.push(typeBox(box, compact, fromOf(box.name), lit(box.name)));
  });

  const description = spec.types
    .map((t) => `${t.kind === "class" ? "class" : t.kind} ${t.name}`)
    .join(", ");
  const relationText = spec.relations
    .map((r) => `${r.from} ${r.type === "extends" ? "extends" : r.type === "implements" ? "implements" : `has a ${r.type} with`} ${r.to}`)
    .join("; ");
  const result = svg(
    geometry.width,
    geometry.height,
    `vk-cd vk-cd--${compact ? "compact" : "full"}`,
    `Class diagram. Types: ${description}.${relationText ? ` ${relationText}.` : ""}`,
    [
      element(
        "g",
        { transform: `translate(${round(geometry.shift.x)} ${round(geometry.shift.y)})` },
        layers
      ),
    ]
  );
  const props = result.properties as Record<string, unknown>;
  props["data-vk-variant"] = compact ? "narrow" : "wide";
  // Below about three quarters of its size the text stops being readable,
  // so the canvas scrolls sideways instead of shrinking further.
  props.style = `min-width: ${Math.round(geometry.width * 0.74)}px`;
  return result;
}

function memberList(spec: DiagramSpec): Element | null {
  const withMembers = spec.types.filter((t) => t.fields.length + t.methods.length > 0);
  if (withMembers.length === 0) return null;
  const list = element(
    "dl",
    { className: ["vk-cd__list"] },
    withMembers.flatMap((t) => [
      element("dt", {}, [
        element("span", { className: ["vk-cd__list-name"] }, [text(t.name)]),
        ...(t.kind !== "class"
          ? [element("span", { className: ["vk-cd__list-kind"] }, [text(t.kind)])]
          : []),
      ]),
      element(
        "dd",
        {},
        [...t.fields, ...t.methods].map((m) => element("span", { className: ["vk-cd__list-member"] }, [text(m)]))
      ),
    ])
  );
  // On phones the boxes show names only; the members are one tap away.
  return element("details", { className: ["vk-cd__members"], "data-vk-variant": "narrow" }, [
    element("summary", {}, [text("Fields and methods")]),
    list,
  ]);
}

export function classDiagram(source: string, index: number): Element {
  const spec = parseDiagram(source);
  const full = drawing(spec, false);
  const compact = drawing(spec, true);
  const list = memberList(spec);
  const width = Number.parseInt(String((full.properties as Record<string, unknown>)["data-vk-width"]), 10);

  const body: ElementContent[] = [
    element(
      "div",
      { className: ["vk-cd"], "data-vk-fit": "", "data-vk-wide": String(width) },
      [
        element("div", { className: ["vk-cd__canvas"] }, [full, compact]),
        ...(spec.steps.length > 0 ? [captionList(spec.steps.map((s) => s.caption))] : []),
        ...(list ? [list] : []),
      ]
    ),
  ];

  return shell({
    kind: "class-diagram",
    index,
    title: spec.title,
    intro: spec.intro,
    steps: Math.max(spec.steps.length, 1),
    body,
  });
}
