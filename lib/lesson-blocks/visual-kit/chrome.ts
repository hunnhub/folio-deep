import type { Element, ElementContent } from "hast";
import { element, text } from "../hast";

/**
 * The frame every kit visual sits in, plus the pieces several visuals share:
 * the step controls, per-step captions, Java code blocks and SVG helpers.
 *
 * Stepping contract (read by components/visual-kit.tsx):
 *   figure[data-vk]            data-vk-steps, data-vk-active
 *   .vk__stack                 holds the step panels in ONE grid cell, so the
 *                              visual is always as tall as its tallest step and
 *                              the controls never move while stepping
 *   [data-vk-panel]            one per step, data-vk-step="k"; data-vk-off
 *                              (visibility: hidden) unless active, data-vk-play
 *                              on the panel whose change animations should run
 *   [data-vk-from] / [data-vk-on]   single-diagram visuals: visible from step k,
 *                              highlighted on the listed steps
 *   [data-vk-nav] [data-vk-go] the controls
 * Without scripting (and in print) every panel shows, top to bottom.
 */

export type KitKind =
  | "heap-view"
  | "dispatch-trace"
  | "class-diagram"
  | "code-compare"
  | "sequence-view"
  | "predict-output"
  | "hash-buckets"
  | "state-machine"
  | "thread-timeline";

const KIND_LABEL: Record<KitKind, string> = {
  "heap-view": "Heap view",
  "dispatch-trace": "Dispatch trace",
  "class-diagram": "Class diagram",
  "code-compare": "Code compare",
  "sequence-view": "Sequence",
  "predict-output": "Predict the output",
  "hash-buckets": "Hash buckets",
  "state-machine": "State machine",
  "thread-timeline": "Thread timeline",
};

export const MAX_STEPS = 8;
export const CAPTION_WORDS = 25;

export function kitId(kind: KitKind, index: number): string {
  return `vk-${kind}-${index}`;
}

export function shell(options: {
  kind: KitKind;
  index: number;
  title?: string;
  intro?: string;
  steps: number;
  body: ElementContent[];
  wide?: boolean;
}): Element {
  const id = kitId(options.kind, options.index);
  const head: ElementContent[] = [
    element("span", { className: ["vk__kind"] }, [
      text(KIND_LABEL[options.kind]),
    ]),
  ];
  if (options.title) {
    head.push(
      element("span", { className: ["vk__title"], id: `${id}-title` }, [
        text(options.title),
      ])
    );
  }
  if (options.intro) {
    head.push(
      element("span", { className: ["vk__intro"] }, [text(options.intro)])
    );
  }

  const children: ElementContent[] = [
    element("figcaption", { className: ["vk__head"] }, head),
    ...options.body,
  ];
  if (options.steps > 1) children.push(controls(id, options.steps));

  return element(
    "figure",
    {
      className: [
        "vk",
        `vk--${options.kind}`,
        options.wide === false ? "vk--column" : "vk--wide",
      ],
      id,
      "data-vk": options.kind,
      "data-vk-steps": String(options.steps),
      "data-vk-active": "0",
      ...(options.title ? { "aria-labelledby": `${id}-title` } : {}),
    },
    children
  );
}

function controls(id: string, steps: number): Element {
  const dots: ElementContent[] = [];
  for (let step = 0; step < steps; step += 1) {
    dots.push(
      element("li", {}, [
        element(
          "button",
          {
            type: "button",
            className: ["vk__dot"],
            "data-vk-go": String(step),
            "aria-label": `Step ${step + 1} of ${steps}`,
            "aria-pressed": step === 0 ? "true" : "false",
            "aria-controls": id,
          },
          []
        ),
      ])
    );
  }

  return element("div", { className: ["vk__controls"] }, [
    element(
      "button",
      {
        type: "button",
        className: ["vk__nav"],
        "data-vk-nav": "prev",
        "aria-controls": id,
        disabled: true,
      },
      [arrowIcon("left"), element("span", {}, [text("Back")])]
    ),
    element("ol", { className: ["vk__dots"] }, dots),
    element("span", { className: ["vk__count"], "aria-hidden": "true" }, [
      text(`1 / ${steps}`),
    ]),
    element(
      "button",
      {
        type: "button",
        className: ["vk__nav", "vk__nav--next"],
        "data-vk-nav": "next",
        "aria-controls": id,
      },
      [element("span", {}, [text("Next")]), arrowIcon("right")]
    ),
    element(
      "p",
      { className: ["vk__status"], role: "status", "aria-live": "polite" },
      []
    ),
  ]);
}

function arrowIcon(direction: "left" | "right"): Element {
  return element(
    "svg",
    {
      className: ["vk__nav-icon"],
      viewBox: "0 0 16 16",
      "aria-hidden": "true",
      focusable: "false",
    },
    [
      element("path", {
        d: direction === "left" ? "M10 3 5 8l5 5" : "M6 3l5 5-5 5",
      }),
    ]
  );
}

/** A per-step panel. Every panel after the first starts hidden. */
export function panel(
  step: number,
  className: string,
  children: ElementContent[],
  extra: Element["properties"] = {}
): Element {
  return element(
    "div",
    {
      className: ["vk__panel", className],
      "data-vk-panel": "",
      "data-vk-step": String(step),
      ...(step > 0 ? { "data-vk-off": "" } : {}),
      ...extra,
    },
    children
  );
}

/**
 * Captions for visuals that keep one diagram and change state on it. Each
 * caption is its own list item so the no-script view reads as a numbered walk.
 */
export function captionList(captions: string[]): Element {
  return element(
    "ol",
    { className: ["vk__captions", "vk__stack"] },
    captions.map((caption, step) =>
      element(
        "li",
        {
          className: ["vk__caption"],
          "data-vk-panel": "",
          "data-vk-step": String(step),
          ...(step > 0 ? { "data-vk-off": "" } : {}),
        },
        [
          element("span", { className: ["vk__step-no"] }, [
            text(`${step + 1}`),
          ]),
          element("span", {}, [text(caption)]),
        ]
      )
    )
  );
}

export function caption(step: number, body: string, lead?: string): Element {
  const children: ElementContent[] = [
    element("span", { className: ["vk__step-no"] }, [text(`${step + 1}`)]),
  ];
  if (lead) {
    children.push(element("span", { className: ["vk__lead"] }, [text(lead)]));
  }
  children.push(element("span", {}, [text(body)]));
  return element("p", { className: ["vk__caption"] }, children);
}

/**
 * A Java block left for rehype-pretty-code to highlight later in the
 * pipeline, so code inside a visual looks exactly like code in the prose.
 * `meta` takes the usual fence meta: `showLineNumbers`, `{3}`, `{2}#1`.
 */
export function javaBlock(code: string, meta = ""): Element {
  const codeElement = element("code", { className: ["language-java"] }, [
    text(code),
  ]);
  codeElement.data = { meta } as Element["data"];
  return element("pre", {}, [codeElement]);
}

/** Visually hidden text for screen readers. */
export function srOnly(value: string): Element {
  return element("span", { className: ["vk-sr"] }, [text(value)]);
}

/* ------------------------------------------------------------------ SVG */

/**
 * Diagram text is set in JetBrains Mono, whose advance width is exactly 0.6em,
 * so box sizes can be computed on the server without measuring.
 */
export const MONO = 0.6;

export function textWidth(value: string, size: number): number {
  return Array.from(value).length * size * MONO;
}

export function svgText(
  x: number,
  y: number,
  value: string,
  className: string,
  anchor: "start" | "middle" | "end" = "start",
  extra: Element["properties"] = {}
): Element {
  return element(
    "text",
    {
      x: round(x),
      y: round(y),
      className: [className],
      "text-anchor": anchor,
      ...extra,
    },
    [text(value)]
  );
}

export function rect(
  x: number,
  y: number,
  width: number,
  height: number,
  className: string,
  radius = 6,
  extra: Element["properties"] = {}
): Element {
  return element("rect", {
    x: round(x),
    y: round(y),
    width: round(width),
    height: round(height),
    rx: radius,
    className: [className],
    ...extra,
  });
}

export function round(value: number): number {
  return Math.round(value * 10) / 10;
}

export type Point = { x: number; y: number };

/** A filled arrowhead whose tip sits at `tip`, pointing away from `from`. */
export function arrowHead(
  tip: Point,
  from: Point,
  className: string,
  size = 7
): Element {
  const angle = Math.atan2(tip.y - from.y, tip.x - from.x);
  const spread = 0.42;
  const a = {
    x: tip.x - size * Math.cos(angle - spread),
    y: tip.y - size * Math.sin(angle - spread),
  };
  const b = {
    x: tip.x - size * Math.cos(angle + spread),
    y: tip.y - size * Math.sin(angle + spread),
  };
  return element("polygon", {
    points: [tip, a, b].map((p) => `${round(p.x)},${round(p.y)}`).join(" "),
    className: [className],
  });
}

export function svg(
  width: number,
  height: number,
  className: string,
  label: string,
  children: ElementContent[]
): Element {
  return element(
    "svg",
    {
      className: [className],
      viewBox: `0 0 ${round(width)} ${round(height)}`,
      width: round(width),
      height: round(height),
      role: "img",
      "aria-label": label,
      "data-vk-width": String(Math.ceil(width)),
    },
    children
  );
}
