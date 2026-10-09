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

  const keys = new Set(relations.map(relationKey));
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
            reader.fail(`${at}.focus[${j}]`, `"${target}" is neither a type nor a relation written "From->To"`);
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

type Geometry = {
  placed: Map<string, Placed>;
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

  const margin = 14;
  return {
    placed,
    width: maxX - minX + margin * 2,
    height: maxY - minY + margin * 2,
    shift: { x: margin - minX, y: margin - minY },
    gapAboveRow,
    gapLeftOfCol,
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

const isInheritance = (r: Relation) => r.type === "extends" || r.type === "implements";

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
};

function routes(spec: DiagramSpec, geometry: Geometry): Route[] {
  const { placed } = geometry;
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
      return horizontal ? other(p).x - other(q).x : other(p).y - other(q).y;
    });
    return [sorted.indexOf(r), sorted.length];
  };

  return spec.relations.flatMap((r): Route[] => {
    const a = placed.get(r.from);
    const b = placed.get(r.to);
    if (!a || !b) return [];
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
    return [{ relation: r, points }];
  });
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

  if (r.label) {
    const mid =
      route.points.length === 4
        ? {
            x: (route.points[1].x + route.points[2].x) / 2,
            y: (route.points[1].y + route.points[2].y) / 2,
          }
        : {
            x: (route.points[0].x + route.points[1].x) / 2,
            y: (route.points[0].y + route.points[1].y) / 2,
          };
    const vertical = Math.abs(route.points[0].x - route.points[route.points.length - 1].x) < 1;
    parts.push(
      svgText(mid.x + (vertical ? 7 : 0), mid.y - (vertical ? 0 : 6), r.label, "vk-cd__label", vertical ? "start" : "middle")
    );
  }
  if (r.ends) {
    const [fromEnd, toEnd] = r.ends;
    const start = route.points[0];
    const end = route.points[route.points.length - 1];
    const u0 = unit(route.points[0], route.points[1]);
    const u1 = inbound;
    const label = (p: Point, u: Point, value: string, back: boolean) => {
      const q = along(along(p, u, back ? -16 : 16), across(u), 9);
      return svgText(q.x, q.y + 4, value, "vk-cd__mult", "middle");
    };
    parts.push(label(start, u0, fromEnd, false), label(end, u1, toEnd, true));
  }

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
  const geometry = place(spec, compact);
  const { placed } = geometry;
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
  routes(spec, geometry).forEach((route) => {
    const from = spec.steps.length > 0
      ? [Math.max(firstShown.get(route.relation.from) ?? 0, firstShown.get(route.relation.to) ?? 0)]
      : [];
    layers.push(edge(route, from, lit(relationKey(route.relation))));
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
