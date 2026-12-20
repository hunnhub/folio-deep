import type { Element, ElementContent } from "hast";
import { element, text } from "../hast";
import { Reader, parseJson } from "../visual-kit/read";

/**
 * An illustrated scene: drawn artwork with a small cast, used where a picture
 * carries the idea better than a diagram (a lesson's opening story, mostly).
 * Each piece of art is code below, drawn in the guide's palette with CSS
 * classes so it follows the light and dark themes, and animated gently in CSS
 * (app/learn/cloud-kit.css, `.ck-scene`). The fence picks the art by name:
 *
 *   ```scene
 *   { "art": "then-and-now", "alt": "...", "labels": ["2005", "Today"], "caption": "..." }
 *   ```
 *
 * Labels sit under the picture as HTML, one per panel, so they stay readable
 * when the drawing shrinks on a phone.
 */

type Attrs = Record<string, string | number>;

/** A tiny hyperscript for SVG: attributes keep their SVG spelling. */
function h(tag: string, attrs: Attrs = {}, ...children: ElementContent[]): Element {
  const properties: Element["properties"] = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class") properties.className = String(value).split(" ");
    else properties[key] = String(value);
  }
  return element(tag, properties, children);
}

/* ── Art: the 2005 server room and the same shop today ──────────────────── */

function rack(x: number, index: number): Element {
  const slots: ElementContent[] = [];
  for (let i = 0; i < 9; i += 1) {
    const y = 110 + i * 21;
    slots.push(
      h("rect", { x: x + 7, y, width: 52, height: 15, rx: 3, class: "sc-slot" }),
      h("circle", {
        cx: x + 49,
        cy: y + 7.5,
        r: 2.2,
        class: `sc-led ${(i + index) % 3 === 0 ? "sc-led--amber" : "sc-led--green"}`,
        style: `--d:${((i * 7 + index * 5) % 11) / 4}s`,
      }),
      h("rect", { x: x + 13, y: y + 6, width: 20, height: 3, rx: 1.5, class: "sc-vent" })
    );
  }
  return h(
    "g",
    {},
    h("rect", { x, y: 98, width: 66, height: 208, rx: 6, class: "sc-rack" }),
    ...slots
  );
}

function box(x: number, y: number, w: number, hgt: number): Element {
  return h(
    "g",
    {},
    h("rect", { x, y, width: w, height: hgt, rx: 3, class: "sc-box" }),
    h("rect", { x, y: y + hgt * 0.18, width: w, height: 5, class: "sc-tape" }),
    h("rect", { x: x + w * 0.58, y: y + hgt * 0.5, width: w * 0.28, height: hgt * 0.24, rx: 1.5, class: "sc-box-label" })
  );
}

function thenAndNow(n: number): ElementContent[] {
  const clipL = `sc-clip-l-${n}`;
  const clipR = `sc-clip-r-${n}`;

  const calendarDays: ElementContent[] = [];
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 6; col += 1) {
      calendarDays.push(
        h("rect", { x: 342 + col * 14, y: 102 + row * 14, width: 9, height: 9, rx: 1.5, class: "sc-day" })
      );
    }
  }

  const bars = [14, 18, 15, 22, 20, 27, 40];
  const screenBars: ElementContent[] = bars.map((v, i) =>
    h("rect", {
      x: 664 + i * 16,
      y: 272 - v,
      width: 10,
      height: v,
      rx: 1.5,
      class: "sc-bar",
      style: `--d:${i * 0.12}s`,
    })
  );
  const capacity = bars.map((v, i) => `${i === 0 ? "M" : "L"}${662 + i * 16} ${268 - v} h14`).join(" ");

  const left = h(
    "g",
    { "clip-path": `url(#${clipL})` },
    h("rect", { x: 16, y: 16, width: 452, height: 362, class: "sc-wall" }),
    h("rect", { x: 16, y: 306, width: 452, height: 72, class: "sc-floor" }),
    h("path", { d: "M16 306 H468", class: "sc-line" }),
    // Heat rising off the racks.
    h(
      "g",
      { class: "sc-heat" },
      h("path", { d: "M62 88 q6 -8 0 -16 q-6 -8 0 -16", class: "sc-wave", style: "--d:0s" }),
      h("path", { d: "M150 88 q6 -8 0 -16 q-6 -8 0 -16", class: "sc-wave", style: "--d:1s" }),
      h("path", { d: "M228 88 q6 -8 0 -16 q-6 -8 0 -16", class: "sc-wave", style: "--d:2s" })
    ),
    rack(36, 0),
    rack(114, 1),
    rack(192, 2),
    // The calendar, with the one day the shop is sized for.
    h("rect", { x: 334, y: 70, width: 96, height: 82, rx: 5, class: "sc-paper" }),
    h("rect", { x: 334, y: 70, width: 96, height: 22, rx: 5, class: "sc-cal-head" }),
    h("rect", { x: 334, y: 84, width: 96, height: 8, class: "sc-cal-head" }),
    h("text", { x: 382, y: 86, class: "sc-cal-text", "text-anchor": "middle" }, text("DEC")),
    ...calendarDays,
    h("circle", { cx: 402.5, cy: 134.5, r: 9.5, class: "sc-ring" }),
    // Boxes of servers still to install.
    box(318, 250, 62, 56),
    box(386, 264, 54, 42),
    box(326, 208, 48, 42),
    // The engineer, carrying one more.
    h(
      "g",
      { class: "sc-worker" },
      h("rect", { x: 268, y: 248, width: 12, height: 54, rx: 5, class: "sc-pants" }),
      h("rect", { x: 285, y: 248, width: 12, height: 54, rx: 5, class: "sc-pants" }),
      h("rect", { x: 264, y: 298, width: 18, height: 8, rx: 4, class: "sc-shoe" }),
      h("rect", { x: 283, y: 298, width: 18, height: 8, rx: 4, class: "sc-shoe" }),
      h("rect", { x: 262, y: 184, width: 40, height: 72, rx: 15, class: "sc-shirt" }),
      h("circle", { cx: 282, cy: 164, r: 16, class: "sc-skin" }),
      h("path", { d: "M266 162 a16 16 0 0 1 32 -2 q-8 -6 -18 -4 q-8 2 -14 6 z", class: "sc-hair" }),
      h("circle", { cx: 277, cy: 166, r: 1.6, class: "sc-eye" }),
      h("circle", { cx: 288, cy: 166, r: 1.6, class: "sc-eye" }),
      h("path", { d: "M278 173 q4 -2 8 0", class: "sc-mouth" }),
      box(258, 210, 48, 38),
      h("circle", { cx: 259, cy: 236, r: 5, class: "sc-skin" }),
      h("circle", { cx: 305, cy: 236, r: 5, class: "sc-skin" }),
      h("path", { d: "M302 150 q3 5 0 8 q-3 -3 0 -8 z", class: "sc-sweat", style: "--d:0s" }),
      h("path", { d: "M262 154 q3 5 0 8 q-3 -3 0 -8 z", class: "sc-sweat", style: "--d:1.1s" })
    )
  );

  const right = h(
    "g",
    { "clip-path": `url(#${clipR})` },
    h("rect", { x: 492, y: 16, width: 452, height: 362, class: "sc-wall sc-wall--light" }),
    h("rect", { x: 492, y: 306, width: 452, height: 72, class: "sc-floor" }),
    h("path", { d: "M492 306 H944", class: "sc-line" }),
    // The cloud, with capacity that comes and goes.
    h("path", {
      d: "M640 150 a30 30 0 0 1 4 -59 a44 44 0 0 1 84 -16 a34 34 0 0 1 62 18 a28 28 0 0 1 2 57 z",
      class: "sc-cloud",
    }),
    h("rect", { x: 668, y: 104, width: 34, height: 12, rx: 3, class: "sc-slab" }),
    h("rect", { x: 668, y: 120, width: 34, height: 12, rx: 3, class: "sc-slab" }),
    h("rect", { x: 708, y: 104, width: 34, height: 12, rx: 3, class: "sc-slab sc-elastic", style: "--d:0s" }),
    h("rect", { x: 708, y: 120, width: 34, height: 12, rx: 3, class: "sc-slab sc-elastic", style: "--d:0.6s" }),
    h("rect", { x: 748, y: 112, width: 34, height: 12, rx: 3, class: "sc-slab sc-elastic", style: "--d:1.2s" }),
    // The connection, with data moving down it.
    h("path", { d: "M718 152 V214", class: "sc-link" }),
    h("circle", { cx: 718, cy: 156, r: 3, class: "sc-packet", style: "--d:0s" }),
    h("circle", { cx: 718, cy: 156, r: 3, class: "sc-packet", style: "--d:0.55s" }),
    h("circle", { cx: 718, cy: 156, r: 3, class: "sc-packet", style: "--d:1.1s" }),
    // Desk, laptop and the bill that follows demand.
    h("rect", { x: 560, y: 284, width: 320, height: 10, rx: 3, class: "sc-desk" }),
    h("rect", { x: 574, y: 294, width: 8, height: 12, class: "sc-desk-leg" }),
    h("rect", { x: 858, y: 294, width: 8, height: 12, class: "sc-desk-leg" }),
    h("rect", { x: 652, y: 216, width: 132, height: 66, rx: 6, class: "sc-laptop" }),
    h("rect", { x: 658, y: 222, width: 120, height: 54, rx: 3, class: "sc-screen" }),
    ...screenBars,
    h("path", { d: capacity, class: "sc-capacity" }),
    h("path", { d: "M640 282 h156 l-8 4 h-140 z", class: "sc-laptop" }),
    h("rect", { x: 806, y: 262, width: 18, height: 22, rx: 3, class: "sc-mug" }),
    h("path", { d: "M824 267 q8 0 8 6 q0 6 -8 6", class: "sc-mug-handle" }),
    h("path", { d: "M811 256 q3 -4 0 -8 M818 256 q3 -4 0 -8", class: "sc-steam" }),
    // The same engineer, sitting down this time.
    h(
      "g",
      { class: "sc-sitter" },
      h("rect", { x: 572, y: 196, width: 10, height: 72, rx: 4, class: "sc-chair" }),
      h("rect", { x: 572, y: 262, width: 58, height: 9, rx: 4, class: "sc-chair" }),
      h("rect", { x: 598, y: 271, width: 7, height: 35, class: "sc-chair" }),
      h("rect", { x: 596, y: 250, width: 58, height: 14, rx: 7, class: "sc-pants" }),
      h("rect", { x: 640, y: 254, width: 13, height: 48, rx: 5, class: "sc-pants" }),
      h("rect", { x: 638, y: 298, width: 22, height: 8, rx: 4, class: "sc-shoe" }),
      h("rect", { x: 588, y: 190, width: 38, height: 70, rx: 15, class: "sc-shirt" }),
      h("path", { d: "M616 206 q22 30 44 68", class: "sc-arm" }),
      h("circle", { cx: 661, cy: 274, r: 5, class: "sc-skin" }),
      h("circle", { cx: 608, cy: 170, r: 16, class: "sc-skin" }),
      h("path", { d: "M592 168 a16 16 0 0 1 32 -2 q-9 -7 -19 -4 q-8 2 -13 6 z", class: "sc-hair" }),
      h("circle", { cx: 615, cy: 171, r: 1.6, class: "sc-eye" }),
      h("path", { d: "M612 178 q4 3 8 0", class: "sc-mouth" })
    ),
    // A plant, because the server room has gone.
    h("path", { d: "M904 306 l4 -30 h26 l4 30 z", class: "sc-pot" }),
    h("path", { d: "M921 276 q-20 -18 -12 -44 q14 20 12 44 z", class: "sc-leaf" }),
    h("path", { d: "M921 276 q18 -22 10 -50 q-16 22 -10 50 z", class: "sc-leaf sc-leaf--dark" }),
    h("path", { d: "M921 276 q-2 -30 4 -56 q8 28 -4 56 z", class: "sc-leaf" })
  );

  return [
    h(
      "defs",
      {},
      h("clipPath", { id: clipL }, h("rect", { x: 16, y: 16, width: 452, height: 362, rx: 14 })),
      h("clipPath", { id: clipR }, h("rect", { x: 492, y: 16, width: 452, height: 362, rx: 14 }))
    ),
    left,
    right,
    h("rect", { x: 16, y: 16, width: 452, height: 362, rx: 14, class: "sc-frame" }),
    h("rect", { x: 492, y: 16, width: 452, height: 362, rx: 14, class: "sc-frame" }),
    h("circle", { cx: 480, cy: 197, r: 15, class: "sc-badge" }),
    h("path", { d: "M473 197 h13 m-5 -5 l5 5 l-5 5", class: "sc-badge-arrow" }),
  ];
}

const ART: Record<
  string,
  { width: number; height: number; panels: number; draw: (n: number) => ElementContent[] }
> = {
  "then-and-now": { width: 960, height: 394, panels: 2, draw: thenAndNow },
};

export function scene(source: string, index: number): Element {
  const reader = new Reader();
  const root = reader.object(parseJson(source), "block", ["art", "alt", "labels", "caption"]);
  if (!root) {
    reader.done();
    throw new Error("unreachable");
  }
  const art = reader.text(root, "art", "block", { max: 40 });
  const alt = reader.text(root, "alt", "block", { max: 300 });
  const caption = reader.text(root, "caption", "block", { optional: true, max: 280 });
  if (art && !ART[art]) {
    reader.fail("block.art", `unknown art "${art}"; known: ${Object.keys(ART).join(", ")}`);
  }
  const labels = reader
    .array(root, "labels", "block", { min: 1, max: 4, optional: true })
    .map((value, i) => {
      if (typeof value === "string" && value.trim() && value.length <= 60) return value.trim();
      reader.fail(`block.labels[${i}]`, "must be a string of at most 60 characters");
      return "";
    });
  if (art && ART[art] && labels.length > 0 && labels.length !== ART[art].panels) {
    reader.fail("block.labels", `"${art}" has ${ART[art].panels} panels, so give ${ART[art].panels} labels`);
  }
  reader.done();

  const piece = ART[art];
  const picture = h(
    "svg",
    {
      viewBox: `0 0 ${piece.width} ${piece.height}`,
      class: "ck-scene__art",
      role: "img",
      "aria-label": alt,
    },
    ...piece.draw(index)
  );

  return element("figure", { className: ["ck", "ck-scene"], "data-ck": "scene" }, [
    picture,
    ...(labels.length > 0
      ? [
          element(
            "div",
            { className: ["ck-scene__labels"], style: `--panels:${labels.length}` },
            labels.map((value) => element("span", {}, [text(value)]))
          ),
        ]
      : []),
    ...(caption
      ? [element("figcaption", { className: ["ck-scene__caption"] }, [text(caption)])]
      : []),
  ]);
}
