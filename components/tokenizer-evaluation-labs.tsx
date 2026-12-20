"use client";

import { useEffect } from "react";

/**
 * Progressive enhancement for the three tokenizer evaluation labs. Every panel
 * is already in the HTML the server sent, so this only decides which one is
 * visible, keeps the live region honest, and slides the two chart markers to
 * the point the reader selected.
 */

type Swap = {
  /** The data attribute a choice button carries, in dataset camelCase. */
  key: string;
  /** Selector for the lab root. */
  lab: string;
  /** Selector for the panels inside it. */
  panel: string;
  /** Which dataset field on the lab records the current choice. */
  active: string;
  /** Which dataset field on a panel holds its id. */
  match: string;
  /** Builds the live-region sentence for the newly shown panel. */
  status: (panel: HTMLElement) => string;
  /** Anything the lab needs beyond swapping visibility. */
  after?: (lab: HTMLElement, panel: HTMLElement) => void;
};

function textOf(scope: ParentNode, selector: string, fallback = ""): string {
  return (
    scope.querySelector<HTMLElement>(selector)?.textContent?.trim() || fallback
  );
}

/** Slide the chart markers and the sweep line onto the selected point. */
function moveChart(lab: HTMLElement, panel: HTMLElement) {
  const x = panel.dataset.x;
  const gainY = panel.dataset.gainY;
  const costY = panel.dataset.costY;
  if (!x || !gainY || !costY) return;

  const place = (selector: string, transform: string) => {
    const target = lab.querySelector<SVGGElement>(selector);
    if (target) target.style.transform = transform;
  };

  place('.tok-curve__marker[data-series="gain"]', `translate(${x}px, ${gainY}px)`);
  place('.tok-curve__marker[data-series="cost"]', `translate(${x}px, ${costY}px)`);

  const sweep = lab.querySelector<SVGLineElement>(".tok-curve__sweep");
  if (sweep) sweep.style.transform = `translateX(${x}px)`;
}

const SWAPS: Swap[] = [
  {
    key: "benchSample",
    lab: "[data-tokenizer-bench]",
    panel: "[data-sample-id]",
    active: "activeSample",
    match: "sampleId",
    status: (panel) => {
      const counts = Array.from(
        panel.querySelectorAll<HTMLElement>(".tok-bench__tokens strong")
      )
        .map((node) => node.textContent?.trim() ?? "")
        .join(", ");
      return `${textOf(panel, ".tok-lab__eyebrow", "Selected input")}. Token counts: ${counts}.`;
    },
  },
  {
    key: "curveStep",
    lab: "[data-vocab-curve]",
    panel: "[data-step-id]",
    active: "activeStep",
    match: "stepId",
    status: (panel) =>
      `${panel.dataset.spoken ?? "Selected size"}. ${textOf(panel, ".tok-curve__headline")}. ${textOf(panel, ".tok-curve__figure-value")} characters per token.`,
    after: moveChart,
  },
  {
    key: "surgeryRoute",
    lab: "[data-vocab-surgery]",
    panel: "[data-route-id]",
    active: "activeRoute",
    match: "routeId",
    status: (panel) =>
      `${textOf(panel, ".tok-lab__eyebrow", "Selected route")}. ${textOf(panel, ".tok-surgery__headline")}. ${textOf(panel, ".tok-surgery__result")}.`,
  },
];

/** dataset camelCase back to the attribute name it came from. */
function dashed(key: string): string {
  return key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

function show(swap: Swap, lab: HTMLElement, id: string) {
  const panels = Array.from(lab.querySelectorAll<HTMLElement>(swap.panel));
  const selected = panels.find((panel) => panel.dataset[swap.match] === id);
  if (!selected) return;

  lab.dataset[swap.active] = id;
  panels.forEach((panel) => {
    panel.hidden = panel !== selected;
  });

  lab
    .querySelectorAll<HTMLButtonElement>(`[data-${dashed(swap.key)}]`)
    .forEach((button) => {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset[swap.key] === id)
      );
    });

  swap.after?.(lab, selected);

  const status = lab.querySelector<HTMLElement>(".tok-lab__status");
  if (status) status.textContent = swap.status(selected);
}

/** The vocabulary stepper is an ordered scale, so it answers to arrow keys. */
function stepBy(lab: HTMLElement, from: HTMLButtonElement, delta: number) {
  const buttons = Array.from(
    lab.querySelectorAll<HTMLButtonElement>("[data-curve-step]")
  );
  const index = buttons.indexOf(from);
  if (index < 0) return;

  const next = buttons[Math.min(Math.max(index + delta, 0), buttons.length - 1)];
  if (!next || next === from) return;

  const swap = SWAPS.find((entry) => entry.key === "curveStep");
  if (!swap) return;
  show(swap, lab, next.dataset.curveStep ?? "");
  next.focus();
}

export function TokenizerEvaluationLabsEnhancer() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".prose");
    if (!root) return;

    const present = SWAPS.filter((swap) => root.querySelector(swap.lab) !== null);
    if (present.length === 0) return;

    present.forEach((swap) => {
      root.querySelectorAll<HTMLElement>(swap.lab).forEach((lab) => {
        lab.dataset.enhanced = "true";
        show(swap, lab, lab.dataset[swap.active] ?? "");
      });
    });

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element) || !root.contains(target)) return;

      for (const swap of present) {
        const button = target.closest<HTMLButtonElement>(
          `[data-${dashed(swap.key)}]`
        );
        if (!button) continue;
        const lab = button.closest<HTMLElement>(swap.lab);
        if (lab) show(swap, lab, button.dataset[swap.key] ?? "");
        return;
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const button = target.closest<HTMLButtonElement>("[data-curve-step]");
      const lab = button?.closest<HTMLElement>("[data-vocab-curve]");
      if (!button || !lab) return;

      const moves: Record<string, number> = {
        ArrowLeft: -1,
        ArrowRight: 1,
        Home: -Infinity,
        End: Infinity,
      };
      const delta = moves[event.key];
      if (delta === undefined) return;

      event.preventDefault();
      stepBy(lab, button, delta);
    };

    root.addEventListener("click", onClick);
    root.addEventListener("keydown", onKeyDown);
    return () => {
      root.removeEventListener("click", onClick);
      root.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return null;
}
